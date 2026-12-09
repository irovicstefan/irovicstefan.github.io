import { Component, computed, inject, input, viewChild } from '@angular/core';
import { UnsavedChanges } from '../../../../core/routing/unsaved-changes.guard';
import { HallWorkspaceComponent } from '../../../../core/venues/halls/hall-workspace/hall-workspace.component';
import { VenuesApi } from '../../data-access/venues.api';
import { VenueSummary } from '../../data-access/venues.types';

// One hall of the venue with its scheme editor (plan 8.5); owners change it, coordinators read it.
@Component({
  selector: 'app-venue-hall-page',
  imports: [HallWorkspaceComponent],
  templateUrl: './venue-hall.page.html',
})
export class VenueHallPage implements UnsavedChanges {
  private readonly workspace = viewChild.required(HallWorkspaceComponent);
  private readonly api = inject(VenuesApi);

  // Bound from the route.
  readonly venueId = input.required<string>();
  readonly hallId = input.required<string>();

  // The venue and the account's role in it, resolved by the portal route; the API checks the role again.
  readonly venue = input.required<VenueSummary>({ alias: 'workspace' });
  protected readonly canManage = computed(() => this.venue().role === 'owner');
  protected readonly client = computed(() => this.api.halls(this.venueId()));
  hasUnsavedChanges(): boolean {
    return this.workspace().hasUnsavedChanges();
  }

  protected readonly listLink = computed(() => ['/venues', this.venueId(), 'halls']);
}
