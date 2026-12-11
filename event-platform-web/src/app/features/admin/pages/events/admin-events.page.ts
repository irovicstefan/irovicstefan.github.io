import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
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
import { filter, map } from 'rxjs';
import {
  EventDraftDialogComponent,
  EventDraftDialogData,
  EventDraftDialogResult,
  announceCreatedEvent,
} from '../../../../core/events/event-draft-dialog/event-draft-dialog.component';
import { VenueEvent, organizerState, organizerStateTone } from '../../../../core/events/venue-event';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { LanguageService } from '../../../../core/i18n/language.service';
import { dateOnlyFormat } from '../../../../shared/date/date-only';
import { matchesSearch } from '../../../../shared/text/search-text';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { TableFilterComponent } from '../../../../shared/ui/table-filter/table-filter.component';
import { AdminApi } from '../../data-access/admin.api';

// Search and filters apply to the loaded list in the browser.
const eventFilters = {
  all: () => true,
  notInvited: (event: VenueEvent) => organizerState(event) === 'notInvited',
  invited: (event: VenueEvent) => organizerState(event) === 'invited',
  accepted: (event: VenueEvent) => organizerState(event) === 'accepted',
  venueInactive: (event: VenueEvent) => !event.venueIsActive,
} satisfies Record<string, (event: VenueEvent) => boolean>;

type EventFilter = keyof typeof eventFilters;

// Event drafts of all partner venues (plan 8.3 EVT-01). A new draft opens right away to invite its organizer.
@Component({
  selector: 'app-admin-events-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTableModule,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    TableFilterComponent,
    TranslocoDirective,
  ],
  templateUrl: './admin-events.page.html',
})
export class AdminEventsPage {
  private readonly api = inject(AdminApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialog = inject(MatDialog);
  private readonly language = inject(LanguageService);
  private readonly notification = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  protected readonly events = rxResource({ stream: () => this.api.listEvents(), defaultValue: [] });
  protected readonly problem = computed(() => getApiProblemDetails(this.events.error()));
  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(this.search.valueChanges, { initialValue: '' });
  protected readonly columns = ['event', 'venue', 'venueStatus', 'date', 'organizer'];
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
          matchesSearch(query, event.name, event.venueName, ...event.organizers.flatMap(({ displayName, email }) => [displayName, email])),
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
    this.dialog
      .open<EventDraftDialogComponent, EventDraftDialogData, EventDraftDialogResult>(EventDraftDialogComponent, {
        data: {
          venues: this.api.listVenues().pipe(map((venues) => venues.filter((venue) => venue.isActive))),
          halls: (venueId) => this.api.venueHalls(venueId!).list(),
          save: (request, venueId) => this.api.createEvent({ ...request, venueId: venueId! }),
          inviteOrganizer: (eventId, email) => this.api.issueOwnerInvitation(eventId, email),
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
