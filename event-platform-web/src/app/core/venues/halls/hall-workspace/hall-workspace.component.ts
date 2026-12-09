import { Component, DestroyRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter, finalize } from 'rxjs';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { SettingActionComponent } from '../../../../shared/ui/setting-action/setting-action.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { getApiProblemDetails } from '../../../http/api-problem-details';
import { HallEditorComponent } from '../hall-editor/hall-editor.component';
import { HallFieldsComponent } from '../hall-fields/hall-fields.component';
import { hallDetailsFormGroup, hallDetailsRequest, hallDetailsValue } from '../hall-form';
import { tableStats } from '../hall-rules';
import { HallLayoutRequest, HallsClient } from '../hall.types';

type HallAction = 'details' | 'layout' | 'delete';

// One hall (plan 8.5) in the detail order of plan 16.7.2: header, details, the scheme editor, then
// deletion. Owners and the admin change it; the venue team reads it. A scheme saved meanwhile by
// someone else (HALL_CHANGED) is loaded again, with a message.
@Component({
  selector: 'app-hall-workspace',
  imports: [
    ErrorStateComponent,
    HallEditorComponent,
    HallFieldsComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    RouterLink,
    SettingActionComponent,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './hall-workspace.component.html',
})
export class HallWorkspaceComponent {
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  readonly client = input.required<HallsClient>();
  readonly hallId = input.required<string>();
  readonly canManage = input(false);
  // Router commands of the hall list (back link, after deleting).
  readonly listLink = input.required<readonly unknown[]>();

  protected readonly hall = rxResource({
    params: () => ({ client: this.client(), hallId: this.hallId() }),
    stream: ({ params }) => params.client.get(params.hallId),
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.hall.error()));
  protected readonly stats = computed(() => (this.hall.hasValue() ? tableStats(this.hall.value().items) : null));
  protected readonly running = signal<HallAction | null>(null);
  protected readonly form = hallDetailsFormGroup();
  private readonly editor = viewChild(HallEditorComponent);
  private deleted = false;

  // Saved details; the form follows them, not the scheme.
  private readonly savedDetails = computed(() => (this.hall.hasValue() ? hallDetailsValue(this.hall.value()) : null), {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });

  constructor() {
    effect(() => {
      const details = this.savedDetails();
      if (details) untracked(() => this.form.reset(details));
    });
  }

  // Unsaved details or scheme, for the page's leave guard; nothing is left to lose once deleted.
  hasUnsavedChanges(): boolean {
    return !this.deleted && (this.form.dirty || !!this.editor()?.dirty());
  }

  protected saveDetails(): void {
    if (this.running()) return;

    this.form.markAllAsTouched();
    if (this.form.invalid || this.form.pristine) return;

    this.running.set('details');
    this.client()
      .updateDetails(this.hallId(), hallDetailsRequest(this.form.getRawValue()))
      .pipe(
        finalize(() => this.running.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (hall) => {
          this.hall.set(hall);
          this.notification.success(this.transloco.translate('halls.detailsSaved'));
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  protected saveLayout(request: HallLayoutRequest): void {
    if (this.running()) return;

    this.running.set('layout');
    this.client()
      .saveLayout(this.hallId(), request)
      .pipe(
        finalize(() => this.running.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (hall) => {
          this.hall.set(hall);
          this.notification.success(this.transloco.translate('halls.schemeSaved'));
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  protected delete(): void {
    if (this.running() || !this.hall.hasValue()) return;

    const params = { name: this.hall.value().name };
    this.confirmation
      .confirm({
        title: this.transloco.translate('halls.delete.title', params),
        message: this.transloco.translate('halls.delete.message', params),
        confirmLabel: this.transloco.translate('halls.delete.confirm'),
        tone: 'danger',
      })
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.running.set('delete');
        this.client()
          .delete(this.hallId())
          .pipe(
            finalize(() => this.running.set(null)),
            takeUntilDestroyed(this.destroyRef),
          )
          .subscribe({
            next: () => {
              this.deleted = true;
              this.notification.success(this.transloco.translate('halls.delete.done', params));
              void this.router.navigate([...this.listLink()]);
            },
            error: (error: unknown) => this.fail(error),
          });
      });
  }

  // A scheme changed meanwhile, or a hall that is gone, is loaded again.
  private fail(error: unknown): void {
    const problem = getApiProblemDetails(error);
    this.notification.error(problem?.detail || this.transloco.translate('common.actionFailed'));
    if (problem?.code === 'HALL_CHANGED' || problem?.status === 404) this.hall.reload();
  }
}
