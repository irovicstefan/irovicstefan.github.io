import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoDirective } from '@jsverse/transloco';
import { HallListComponent } from '../../../../core/venues/halls/hall-list/hall-list.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { VenuesApi } from '../../data-access/venues.api';

// The venue's halls (plan 8.2 VEN-04, 8.5): owners draw each hall's scheme once and every event of the
// venue starts from it; coordinators see them.
@Component({
  selector: 'app-venue-halls-page',
  imports: [EmptyStateComponent, HallListComponent, TranslocoDirective],
  templateUrl: './venue-halls.page.html',
})
export class VenueHallsPage {
  private readonly api = inject(VenuesApi);

  // Bound from the route.
  readonly venueId = input.required<string>();

  protected readonly isDemo = computed(() => this.venueId() === 'demo');
  private readonly venue = rxResource({
    params: () => (this.isDemo() ? undefined : this.venueId()),
    stream: ({ params }) => this.api.get(params),
  });
  protected readonly canManage = computed(() => this.venue.value()?.role === 'owner');
  protected readonly client = computed(() => this.api.halls(this.venueId()));
  protected readonly hallLink = (hallId: string) => ['/venues', this.venueId(), 'halls', hallId];
}
