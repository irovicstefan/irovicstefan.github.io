import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter, finalize } from 'rxjs';
import { EventLayoutEntry, EventLayouts, tableLabelIn } from '../../../../core/events/layout/event-layout.types';
import { isHallTable } from '../../../../core/venues/halls/hall-rules';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { problemMessage } from '../../../../core/http/problem-message';
import { isPrototypeEvent } from '../../../../core/prototype/prototype-data';
import { VenueProfileViewComponent } from '../../../../core/venues/venue-profile-view/venue-profile-view.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import {
  EventTableNameDialogComponent,
  EventTableNameDialogData,
} from '../../components/event-table-name-dialog/event-table-name-dialog.component';
import { EventTablePlanComponent } from '../../components/event-table-plan/event-table-plan.component';
import { EventSummary, EventsApi } from '../../data-access/events.api';

// Seating for the event's members (plan 8.5): the tables of every hall the venue gave the event (each
// its own copy of the hall scheme), one section per hall with the totals over all halls on top, then the
// venue (VEN-01). With several halls tables are named with their hall ("Terasa · 1"). Owners and
// editors name tables for the event and leave out the ones they do not need; viewers read. Assigning guests to tables follows
// with the guest list (P1-09, P1-11).
@Component({
  selector: 'app-event-seating-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    EventTablePlanComponent,
    LoadingStateComponent,
    MatButtonModule,
    TranslocoDirective,
    VenueProfileViewComponent,
  ],
  templateUrl: './event-seating.page.html',
})
export class EventSeatingPage {
  private readonly api = inject(EventsApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);
  private readonly transloco = inject(TranslocoService);

  // Bound from the route. The event as the portal resolved it, with the member's role (only the name for
  // the example event); the role decides the actions, the API checks them again.
  readonly eventId = input.required<string>();
  readonly event = input.required<Partial<EventSummary>>({ alias: 'workspace' });

  protected readonly isDemo = computed(() => isPrototypeEvent(this.eventId()));
  private readonly realEventId = computed(() => (this.isDemo() ? undefined : this.eventId()));
  protected readonly canEdit = computed(() => this.event().role === 'owner' || this.event().role === 'editor');

  protected readonly venue = rxResource({ params: this.realEventId, stream: ({ params }) => this.api.getVenue(params) });
  protected readonly venueProblem = computed(() => getApiProblemDetails(this.venue.error()));
  protected readonly noVenue = computed(() => this.venueProblem()?.status === 404);

  protected readonly layouts = rxResource({ params: this.realEventId, stream: ({ params }) => this.api.getLayouts(params) });
  protected readonly layoutsProblem = computed(() => getApiProblemDetails(this.layouts.error()));
  protected readonly severalHalls = computed(() => (this.layouts.value()?.layouts.length ?? 0) > 1);
  // Over all halls; only tables in use count their seats.
  protected readonly totals = computed(() => {
    const layouts = this.layouts.value()?.layouts ?? [];
    const tables = layouts.flatMap(({ items }) => items.filter(({ type }) => isHallTable(type)));
    const used = tables.filter(({ isUnused }) => !isUnused);
    return {
      halls: layouts.length,
      used: used.length,
      total: tables.length,
      seats: used.reduce((sum, { maxSeats }) => sum + (maxSeats ?? 0), 0),
    };
  });
  protected readonly saving = signal(false);

  protected rename(table: EventLayoutEntry): void {
    if (this.saving()) return;

    const eventId = this.eventId();
    const label = this.labelOf(table);
    this.dialog
      .open<EventTableNameDialogComponent, EventTableNameDialogData, EventLayouts>(EventTableNameDialogComponent, {
        data: { table, label, save: (name) => this.api.setTableName(eventId, table.id, name) },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe((layouts) => {
        this.layouts.set(layouts);
        const name = layouts.layouts.flatMap(({ items }) => items).find(({ id }) => id === table.id)?.name;
        this.notification.success(
          this.transloco.translate(name ? 'eventPortal.seating.named' : 'eventPortal.seating.nameRemoved', { label, name }),
        );
      });
  }

  protected toggleUse(table: EventLayoutEntry): void {
    if (this.saving()) return;

    const isUnused = !table.isUnused;
    const label = this.labelOf(table);
    this.saving.set(true);
    this.api
      .setTableUnused(this.eventId(), table.id, isUnused)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (layouts) => {
          this.layouts.set(layouts);
          this.notification.success(this.transloco.translate(isUnused ? 'halls.markedUnused' : 'halls.markedUsed', { label }));
        },
        error: (error: unknown) => {
          this.notification.error(problemMessage(error, this.transloco));
          // The venue removed the table or the hall meanwhile.
          if (getApiProblemDetails(error)?.status === 404) this.layouts.reload();
        },
      });
  }

  // With several halls a table is named with its hall.
  private labelOf(table: EventLayoutEntry): string {
    const hall = this.severalHalls()
      ? this.layouts.value()?.layouts.find(({ items }) => items.some(({ id }) => id === table.id))?.hall.name
      : null;
    return tableLabelIn(hall ?? null, table.label);
  }
}
