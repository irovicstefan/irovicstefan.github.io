import { Component, computed, inject, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { isPrototypeVenue } from '../../../../core/prototype/prototype-data';
import { HallListComponent } from '../../../../core/venues/halls/hall-list/hall-list.component';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { VenuesApi } from '../../data-access/venues.api';
import { VenueSummary } from '../../data-access/venues.types';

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

  protected readonly isDemo = computed(() => isPrototypeVenue(this.venueId()));
  // The venue and the account's role in it, resolved by the portal route; the API checks the role again.
  readonly venue = input.required<VenueSummary>({ alias: 'workspace' });
  protected readonly canManage = computed(() => this.venue().role === 'owner');
  protected readonly client = computed(() => this.api.halls(this.venueId()));
  protected readonly hallLink = (hallId: string) => ['/venues', this.venueId(), 'halls', hallId];
}
