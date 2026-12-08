import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { HallWorkspaceComponent } from '../../../../core/venues/halls/hall-workspace/hall-workspace.component';
import { VenuesApi } from '../../data-access/venues.api';

// One hall of the venue with its scheme editor (plan 8.5); owners change it, coordinators read it.
@Component({
  selector: 'app-venue-hall-page',
  imports: [HallWorkspaceComponent],
  templateUrl: './venue-hall.page.html',
})
export class VenueHallPage {
  private readonly api = inject(VenuesApi);

  // Bound from the route.
  readonly venueId = input.required<string>();
  readonly hallId = input.required<string>();

  private readonly venue = rxResource({ params: () => this.venueId(), stream: ({ params }) => this.api.get(params) });
  protected readonly canManage = computed(() => this.venue.value()?.role === 'owner');
  protected readonly client = computed(() => this.api.halls(this.venueId()));
  protected readonly listLink = computed(() => ['/venues', this.venueId(), 'halls']);
}
