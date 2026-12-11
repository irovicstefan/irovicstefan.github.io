import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
import {
  EventDraftDialogComponent,
  EventDraftDialogData,
  EventDraftDialogResult,
  announceCreatedEvent,
} from '../../../../core/events/event-draft-dialog/event-draft-dialog.component';
import { VenueEvent, organizerState, organizerStateTone } from '../../../../core/events/venue-event';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { LanguageService } from '../../../../core/i18n/language.service';
import { isPrototypeVenue } from '../../../../core/prototype/prototype-data';
import { dateOnlyFormat } from '../../../../shared/date/date-only';
import { matchesSearch } from '../../../../shared/text/search-text';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { TableFilterComponent } from '../../../../shared/ui/table-filter/table-filter.component';
import { PrototypeVenueEventsComponent } from '../../components/prototype-venue-events/prototype-venue-events.component';
import { VenuesApi } from '../../data-access/venues.api';
import { VenueSummary } from '../../data-access/venues.types';

// Search and filters apply to the loaded list in the browser, as in the admin portal.
const eventFilters = {
  all: () => true,
  notInvited: (event: VenueEvent) => organizerState(event) === 'notInvited',
  invited: (event: VenueEvent) => organizerState(event) === 'invited',
  accepted: (event: VenueEvent) => organizerState(event) === 'accepted',
} satisfies Record<string, (event: VenueEvent) => boolean>;

type EventFilter = keyof typeof eventFilters;

// Events of the venue (plan 8.2 VEN-02). Owners create drafts; a new draft opens right away to
// invite its organizer. The example venue ("demo") shows the prototype list.
@Component({
  selector: 'app-venue-events-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTableModule,
    PrototypeVenueEventsComponent,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    TableFilterComponent,
    TranslocoDirective,
  ],
  templateUrl: './venue-events.page.html',
})
export class VenueEventsPage {
  private readonly api = inject(VenuesApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // Bound from the route.
  readonly venueId = input.required<string>();

  protected readonly isDemo = computed(() => isPrototypeVenue(this.venueId()));
  private readonly realVenueId = computed(() => (this.isDemo() ? undefined : this.venueId()));
  // The venue and the account's role in it, resolved by the portal route; the API checks the role again.
  readonly venue = input.required<VenueSummary>({ alias: 'workspace' });
  protected readonly events = rxResource({
    params: this.realVenueId,
    stream: ({ params }) => this.api.listEvents(params),
    defaultValue: [],
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.events.error()));
  protected readonly canCreate = computed(() => this.venue().role === 'owner');
  protected readonly columns = ['event', 'date', 'organizer'];
  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(this.search.valueChanges, { initialValue: '' });
  protected readonly filters = Object.keys(eventFilters) as EventFilter[];
  protected readonly filter = signal<EventFilter>('all');
  protected readonly rows = computed(() => {
    const format = dateOnlyFormat(this.language.active());
    const query = this.query();
    const matchesFilter = eventFilters[this.filter()];
    return this.events
      .value()
      .filter(
        (event) =>
          matchesFilter(event) &&
          matchesSearch(query, event.name, ...event.organizers.flatMap(({ displayName, email }) => [displayName, email])),
      )
      .map((event) => {
        const state = organizerState(event);
        return { ...event, dateLabel: format.format(new Date(event.date)), state, tone: organizerStateTone[state] };
      });
  });

  protected showAll(): void {
    this.search.setValue('');
    this.filter.set('all');
  }

  protected createEvent(): void {
    const venueId = this.venueId();
    this.dialog
      .open<EventDraftDialogComponent, EventDraftDialogData, EventDraftDialogResult>(EventDraftDialogComponent, {
        data: {
          halls: () => this.api.halls(venueId).list(),
          save: (request) => this.api.createEvent(venueId, request),
          inviteOrganizer: (eventId, email) => this.api.issueOwnerInvitation(venueId, eventId, email),
        },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe((result) => {
        announceCreatedEvent(result, this.notification, this.transloco);
        void this.router.navigate([result.event.id], { relativeTo: this.route });
      });
  }
}
