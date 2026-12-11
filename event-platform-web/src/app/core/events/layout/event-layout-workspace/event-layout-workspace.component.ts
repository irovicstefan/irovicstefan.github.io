import { Component, booleanAttribute, DestroyRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, filter, finalize } from 'rxjs';
import { ConfirmationDialogService } from '../../../../shared/ui/confirmation-dialog/confirmation-dialog.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { SettingActionComponent } from '../../../../shared/ui/setting-action/setting-action.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { getApiProblemDetails } from '../../../http/api-problem-details';
import { problemMessage } from '../../../http/problem-message';
import { HallEditorComponent, HallTableUse } from '../../../venues/halls/hall-editor/hall-editor.component';
import { HallLayoutRequest } from '../../../venues/halls/hall.types';
import { EventHallDialogComponent, EventHallDialogData } from '../event-hall-dialog/event-hall-dialog.component';
import { EventLayoutClient, EventLayoutDetail, eventScheme } from '../event-layout.types';

type LayoutAction = 'hall' | 'retake' | 'layout' | 'table';

// The venue's screen of an event's layout (plan 8.5 "Raspored događaja"): the hall it was copied
// from, then the copy in the scheme editor. Venue owners and the admin choose or change the hall, take
// the hall's newer scheme again, change the copy and mark tables unused; the venue team reads it. A
// layout changed meanwhile (EVENT_LAYOUT_CHANGED) is loaded again, with a message. Texts: scopes
// "eventLayout" and "halls".
@Component({
  selector: 'app-event-layout-workspace',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    HallEditorComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    SettingActionComponent,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './event-layout-workspace.component.html',
})
export class EventLayoutWorkspaceComponent {
  private readonly confirmation = inject(ConfirmationDialogService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  readonly client = input.required<EventLayoutClient>();
  readonly canManage = input(false, { transform: booleanAttribute });
  // Router commands of the event page (back link).
  readonly eventLink = input.required<readonly unknown[]>();

  protected readonly layout = rxResource({
    params: () => this.client(),
    stream: ({ params }) => params.get(),
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.layout.error()));
  // 404: the venue has not chosen the hall yet (or the event is gone, which the event page tells).
  protected readonly noHall = computed(() => this.problem()?.status === 404);
  protected readonly scheme = computed(() => (this.layout.hasValue() ? eventScheme(this.layout.value()) : null));
  protected readonly running = signal<LayoutAction | null>(null);
  private readonly editor = viewChild(HallEditorComponent);
  // A new copy replaces the scheme, so unsaved changes are saved or discarded first.
  protected readonly editorDirty = computed(() => !!this.editor()?.dirty());

  // Unsaved changes of the copy, for the page's leave guard.
  hasUnsavedChanges(): boolean {
    return this.editorDirty();
  }

  protected chooseHall(): void {
    if (this.running() || this.editorDirty()) return;

    const current = this.layout.hasValue() ? this.layout.value() : null;
    this.dialog
      .open<EventHallDialogComponent, EventHallDialogData, EventLayoutDetail>(EventHallDialogComponent, {
        data: { client: this.client(), current },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((layout) => {
        if (!layout) {
          // A copy refused as changed meanwhile is shown as it is now.
          if (current) this.layout.reload();
          return;
        }
        this.layout.set(layout);
        this.notification.success(this.transloco.translate('eventLayout.copied', { name: layout.hall.name }));
      });
  }

  // The same hall's newer scheme; tables from the same hall item keep the organizer's choices.
  protected retake(layout: EventLayoutDetail): void {
    if (this.running() || this.editorDirty()) return;

    const params = { name: layout.hall.name };
    this.confirmation
      .confirm({
        title: this.transloco.translate('eventLayout.retake.title', params),
        message: this.transloco.translate('eventLayout.retake.message', params),
        confirmLabel: this.transloco.translate('eventLayout.retake.confirm'),
      })
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.run('retake', this.client().copyHall(layout.hall.id, layout.version), 'eventLayout.retake.done', params));
  }

  protected saveLayout(request: HallLayoutRequest): void {
    this.run('layout', this.client().saveLayout(request), 'eventLayout.saved');
  }

  protected setTableUse({ id, isUnused }: HallTableUse): void {
    const table = this.layout.value()?.items.find((item) => item.id === id);
    this.run('table', this.client().setTableUnused(id, isUnused), isUnused ? 'eventLayout.markedUnused' : 'eventLayout.markedUsed', {
      name: table?.label ?? '',
    });
  }

  private run(action: LayoutAction, request: Observable<EventLayoutDetail>, doneKey: string, params?: Record<string, string>): void {
    if (this.running()) return;

    this.running.set(action);
    request
      .pipe(
        finalize(() => this.running.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (layout) => {
          this.layout.set(layout);
          this.notification.success(this.transloco.translate(doneKey, params));
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  // A layout changed meanwhile, or a table that is gone, is loaded again.
  private fail(error: unknown): void {
    const problem = getApiProblemDetails(error);
    this.notification.error(problemMessage(error, this.transloco));
    if (problem?.code === 'EVENT_LAYOUT_CHANGED' || problem?.status === 404) this.layout.reload();
  }
}
