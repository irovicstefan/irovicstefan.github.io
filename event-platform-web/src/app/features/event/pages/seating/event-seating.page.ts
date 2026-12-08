import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { TranslocoDirective } from '@jsverse/transloco';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { isPrototypeEvent } from '../../../../core/prototype/prototype-data';
import { VenueProfileViewComponent } from '../../../../core/venues/venue-profile-view/venue-profile-view.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { EventsApi } from '../../data-access/events.api';

// Seating for the event's members (plan 8.5): first the venue (VEN-01), so the organizer knows where
// the event takes place before entering guests. The venue's tables follow once it prepares the
// event's table plan (plan 19.1, phase 3).
@Component({
  selector: 'app-event-seating-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    TranslocoDirective,
    VenueProfileViewComponent,
  ],
  templateUrl: './event-seating.page.html',
})
export class EventSeatingPage {
  private readonly api = inject(EventsApi);

  // Bound from the route.
  readonly eventId = input.required<string>();

  protected readonly isDemo = computed(() => isPrototypeEvent(this.eventId()));
  protected readonly venue = rxResource({
    params: () => (this.isDemo() ? undefined : this.eventId()),
    stream: ({ params }) => this.api.getVenue(params),
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.venue.error()));
}
