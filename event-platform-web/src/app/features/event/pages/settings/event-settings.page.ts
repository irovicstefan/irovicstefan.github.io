import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter, finalize, switchMap } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { LanguageService } from '../../../../core/i18n/language.service';
import { isPrototypeEvent } from '../../../../core/prototype/prototype-data';
import { TeamManagerComponent } from '../../../../core/teams/team-manager/team-manager.component';
import { WorkspaceService } from '../../../../core/workspaces/workspace.service';
import { eventRoles } from '../../../../core/workspaces/workspace.types';
import { dateOnlyFormat, fromDateOnly, startOfToday, toDateOnly } from '../../../../shared/date/date-only';
import { requiredText } from '../../../../shared/forms/required-text';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { SettingActionComponent } from '../../../../shared/ui/setting-action/setting-action.component';
import { EventSummary, EventsApi } from '../../data-access/events.api';

// Same limit as the API (Event.MaxNameLength).
const nameMaxLength = 200;

type SettingsAction = 'details' | 'delete';

// "Collaborators & settings" of an event (plan 8.3 EVT-03, EVT-09, 14.2): the owner manages the
// collaborators, changes the name and date and can delete the event (soft delete: it disappears for
// its members and the venue). Other members see the details only.
@Component({
  selector: 'app-event-settings-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
    ReactiveFormsModule,
    SettingActionComponent,
    TeamManagerComponent,
    TranslocoDirective,
  ],
  templateUrl: './event-settings.page.html',
})
export class EventSettingsPage {
  private readonly api = inject(EventsApi);
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly language = inject(LanguageService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly workspaces = inject(WorkspaceService);

  // Bound from the route.
  readonly eventId = input.required<string>();

  protected readonly isDemo = computed(() => isPrototypeEvent(this.eventId()));
  protected readonly event = rxResource({
    params: () => (this.isDemo() ? undefined : this.eventId()),
    stream: ({ params }) => this.api.get(params),
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.event.error()));
  protected readonly isOwner = computed(() => this.event.value()?.role === 'owner');
  protected readonly team = computed(() => this.api.team(this.eventId()));
  protected readonly roles = eventRoles;
  protected readonly dateLabel = computed(() => {
    const event = this.event.value();
    return event ? dateOnlyFormat(this.language.active()).format(new Date(event.date)) : '';
  });
  protected readonly running = signal<SettingsAction | null>(null);
  protected readonly nameMaxLength = nameMaxLength;
  protected readonly minDate = startOfToday();
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [requiredText, Validators.maxLength(nameMaxLength)] }),
    date: new FormControl<Date | null>(null, Validators.required),
  });

  constructor() {
    // The form follows the saved event; a failed save keeps what was typed.
    effect(() => {
      const event = this.event.value();
      if (event) untracked(() => this.form.reset({ name: event.name, date: fromDateOnly(event.date) }));
    });
  }

  protected save(): void {
    if (this.running()) return;

    this.form.markAllAsTouched();
    const { name, date } = this.form.getRawValue();
    if (this.form.invalid || this.form.pristine || !date) return;

    this.running.set('details');
    this.api
      .update(this.eventId(), { name: name.trim(), date: toDateOnly(date) })
      .pipe(
        finalize(() => this.running.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (saved) => {
          this.event.set(saved);
          this.notification.success(this.transloco.translate('eventPortal.settings.saved'));
          this.refreshPortalName();
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  protected delete(event: EventSummary): void {
    if (this.running()) return;

    const params = { name: event.name };
    this.confirmation
      .confirm({
        title: this.transloco.translate('eventPortal.settings.delete.title', params),
        message: this.transloco.translate('eventPortal.settings.delete.message', params),
        confirmLabel: this.transloco.translate('eventPortal.settings.delete.confirm'),
        tone: 'danger',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.running.set('delete');
          return this.api.delete(event.id).pipe(finalize(() => this.running.set(null)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notification.success(this.transloco.translate('eventPortal.settings.delete.done', params));
          // The start page resolves the memberships again and opens another workspace (or the profile).
          void this.router.navigateByUrl('/');
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  // The shell shows the event name (resolved by the portal route) and the header switcher lists
  // the account's events; both are loaded again after a rename.
  private refreshPortalName(): void {
    this.workspaces
      .memberships(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => undefined });
    void this.router.navigate(['.'], { relativeTo: this.route, onSameUrlNavigation: 'reload' });
  }

  private fail(error: unknown): void {
    const problem = getApiProblemDetails(error);
    this.notification.error(problem?.detail || this.transloco.translate('common.actionFailed'));
    if (problem?.status === 403 || problem?.status === 404) this.event.reload();
  }
}
