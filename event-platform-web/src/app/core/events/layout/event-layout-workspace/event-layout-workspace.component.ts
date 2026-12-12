import { Component, booleanAttribute, DestroyRef, computed, inject, input, signal, viewChild } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { Observable, filter, finalize, switchMap } from 'rxjs';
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
import { EventLayoutClient, EventLayoutDetail, EventLayouts, eventScheme, layoutHasGuests } from '../event-layout.types';

type LayoutAction = 'retake' | 'reset' | 'layout' | 'table' | 'remove';

// Conflicts the current copy explains once it is loaded again.
const reloadingCodes = new Set(['EVENT_LAYOUT_CHANGED', 'EVENT_LAYOUT_HAS_GUESTS', 'TABLE_HAS_GUESTS']);

// The venue's screen of one hall of an event (plan 8.5 "Raspored događaja"): the event's copy of the
// hall's scheme in the scheme editor. Venue owners and the admin change the copy, mark tables unused,
// take the hall's newer scheme, reset the copy to the hall's scheme and remove the hall from the event
// (dangerous actions at the bottom); the venue team reads it. While guests are seated in the hall, the
// copy is not taken again, reset or removed (plan 8.5): those actions are off and say why, and the editor
// keeps the seated tables. A copy changed meanwhile (EVENT_LAYOUT_CHANGED) is loaded again, with a
// message; so is one where guests were seated meanwhile (EVENT_LAYOUT_HAS_GUESTS, TABLE_HAS_GUESTS); a
// hall removed meanwhile shows that it is gone. Texts: scopes "eventLayout" and "halls".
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
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  readonly client = input.required<EventLayoutClient>();
  readonly layoutId = input.required<string>();
  readonly canManage = input(false, { transform: booleanAttribute });
  // Router commands of the event page (back link, and where removing the hall leads).
  readonly eventLink = input.required<readonly unknown[]>();

  // All halls of the event: every change answers with them.
  protected readonly layouts = rxResource({
    params: () => this.client(),
    stream: ({ params }) => params.list(),
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.layouts.error()));
  protected readonly layout = computed(() =>
    this.layouts.hasValue() ? (this.layouts.value().layouts.find(({ id }) => id === this.layoutId()) ?? null) : undefined,
  );
  protected readonly scheme = computed(() => {
    const layout = this.layout();
    return layout ? eventScheme(layout, this.layouts.value()!.itemLimit) : null;
  });
  protected readonly hasGuests = computed(() => {
    const layout = this.layout();
    return !!layout && layoutHasGuests(layout);
  });
  protected readonly running = signal<LayoutAction | null>(null);
  private readonly editor = viewChild(HallEditorComponent);
  // A new copy replaces the scheme and removal drops it, so unsaved changes are saved or discarded first.
  protected readonly editorDirty = computed(() => !!this.editor()?.dirty());

  // Unsaved changes of the copy, for the page's leave guard.
  hasUnsavedChanges(): boolean {
    return this.editorDirty();
  }

  // Copies the hall's current scheme again: its newer scheme ('retake'), or the same one to undo the
  // event's changes to the copy ('reset', which discards them, so it is confirmed as dangerous). Tables
  // from the same hall item keep the organizer's choices either way.
  protected retake(layout: EventLayoutDetail, action: 'retake' | 'reset'): void {
    if (this.running() || this.editorDirty() || this.hasGuests()) return;

    const params = { name: layout.hall.name };
    this.confirmation
      .confirm({
        title: this.transloco.translate(`eventLayout.${action}.title`, params),
        message: this.transloco.translate(`eventLayout.${action}.message`, params),
        confirmLabel: this.transloco.translate(`eventLayout.${action}.confirm`),
        tone: action === 'reset' ? 'danger' : 'default',
      })
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.run(action, this.client().retake(layout.id, layout.version), `eventLayout.${action}.done`, params));
  }

  protected saveLayout(request: HallLayoutRequest): void {
    this.run('layout', this.client().saveLayout(this.layoutId(), request), 'eventLayout.saved');
  }

  protected setTableUse({ id, isUnused }: HallTableUse): void {
    const table = this.layout()?.items.find((item) => item.id === id);
    this.run('table', this.client().setTableUnused(id, isUnused), isUnused ? 'halls.markedUnused' : 'halls.markedUsed', {
      label: table?.label ?? '',
    });
  }

  // Back to the event page, which lists the halls left.
  protected remove(layout: EventLayoutDetail): void {
    if (this.running() || this.editorDirty() || this.hasGuests()) return;

    const params = { name: layout.hall.name };
    this.confirmation
      .confirm({
        title: this.transloco.translate('eventLayout.remove.title', params),
        message: this.transloco.translate('eventLayout.remove.message', params),
        confirmLabel: this.transloco.translate('eventLayout.remove.action'),
        tone: 'danger',
      })
      .pipe(
        filter(Boolean),
        switchMap(() => {
          this.running.set('remove');
          return this.client()
            .remove(layout.id)
            .pipe(finalize(() => this.running.set(null)));
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.notification.success(this.transloco.translate('eventLayout.remove.done', params));
          void this.router.navigate(this.eventLink());
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  private run(action: LayoutAction, request: Observable<EventLayouts>, doneKey: string, params?: Record<string, string>): void {
    if (this.running()) return;

    this.running.set(action);
    request
      .pipe(
        finalize(() => this.running.set(null)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (layouts) => {
          this.layouts.set(layouts);
          this.notification.success(this.transloco.translate(doneKey, params));
        },
        error: (error: unknown) => this.fail(error),
      });
  }

  // A copy changed meanwhile, a hall or table that is gone, or guests seated meanwhile: loaded again.
  private fail(error: unknown): void {
    const problem = getApiProblemDetails(error);
    this.notification.error(problemMessage(error, this.transloco));
    if (problem?.status === 404 || (problem?.code && reloadingCodes.has(problem.code))) this.layouts.reload();
  }
}
