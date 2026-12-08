import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { filter } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { LanguageService } from '../../../../core/i18n/language.service';
import { prototypeEvents } from '../../../../core/prototype/prototype-data';
import { PrototypeEventService } from '../../../../core/prototype/prototype-event.service';
import { dateOnlyFormat } from '../../../../shared/date/date-only';
import { matchesSearch } from '../../../../shared/text/search-text';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { NotificationService } from '../../../../shared/ui/notification/notification.service';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import {
  EventDraftDialogComponent,
  EventDraftDialogData,
  EventDraftDialogResult,
} from '../../components/event-draft-dialog/event-draft-dialog.component';
import { VenuesApi } from '../../data-access/venues.api';
import { VenueEvent } from '../../data-access/venues.types';
import { organizerState, organizerStateTone } from '../../venue-events';

// Search and filters apply to the loaded list in the browser, as in the admin portal.
const eventFilters = {
  all: () => true,
  notInvited: (event: VenueEvent) => organizerState(event) === 'notInvited',
  invited: (event: VenueEvent) => organizerState(event) === 'invited',
  accepted: (event: VenueEvent) => organizerState(event) === 'accepted',
} satisfies Record<string, (event: VenueEvent) => boolean>;

type EventFilter = keyof typeof eventFilters;

// Events of the venue (plan 8.2 VEN-02). Owners create drafts; a new draft opens right away to
// invite its organizer. The "demo" venue keeps the prototype list.
@Component({
  selector: 'app-venue-events-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatButtonToggleModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTableModule,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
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
  private readonly prototype = inject(PrototypeEventService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);

  // Bound from the route.
  readonly venueId = input.required<string>();

  protected readonly isDemo = computed(() => this.venueId() === 'demo');
  private readonly realVenueId = computed(() => (this.isDemo() ? undefined : this.venueId()));
  // The account's role decides whether it may create drafts; the API checks it again.
  private readonly venue = rxResource({ params: this.realVenueId, stream: ({ params }) => this.api.get(params) });
  protected readonly events = rxResource({
    params: this.realVenueId,
    stream: ({ params }) => this.api.listEvents(params),
    defaultValue: [],
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.events.error()));
  protected readonly canCreate = computed(() => this.venue.value()?.role === 'owner');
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

  protected readonly demoEvents = computed(() => {
    const format = new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'long' });
    return prototypeEvents.map((event) => ({
      ...event,
      dateLabel: format.format(new Date(event.date)),
      paid: this.prototype.isPaid(event.id),
    }));
  });

  protected showAll(): void {
    this.search.setValue('');
    this.filter.set('all');
  }

  protected createEvent(): void {
    this.dialog
      .open<EventDraftDialogComponent, EventDraftDialogData, EventDraftDialogResult>(EventDraftDialogComponent, {
        data: { venueId: this.venueId() },
        width: '32rem',
        maxWidth: 'calc(100vw - 2rem)',
      })
      .afterClosed()
      .pipe(filter(Boolean), takeUntilDestroyed(this.destroyRef))
      .subscribe(({ event, invitation }) => {
        this.announceCreated(event.name, invitation);
        void this.router.navigate([event.id], { relativeTo: this.route });
      });
  }

  // One message for the new event and, when an address was given, its invitation.
  private announceCreated(name: string, invitation: EventDraftDialogResult['invitation']): void {
    const t = (key: string, params: Record<string, string> = {}) =>
      this.transloco.translate(`venuePortal.create.${key}`, { name, ...params });
    if (!invitation) {
      this.notification.success(t('created'));
    } else if (invitation.outcome === 'failed') {
      this.notification.warning(t('createdNotInvited', { reason: invitation.reason }));
    } else if (invitation.outcome === 'sent') {
      this.notification.success(t('createdInvited', { email: invitation.email }));
    } else {
      this.notification.warning(t('createdNotSent'));
    }
  }
}
