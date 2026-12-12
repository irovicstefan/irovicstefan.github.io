import { Component, computed, inject, input, viewChild } from '@angular/core';
import { EventLayoutWorkspaceComponent } from '../../../../core/events/layout/event-layout-workspace/event-layout-workspace.component';
import { UnsavedChanges } from '../../../../core/routing/unsaved-changes.guard';
import { VenuesApi } from '../../data-access/venues.api';
import { VenueSummary } from '../../data-access/venues.types';

// One hall of an event of the venue (plan 8.5): owners adapt the event's copy of the hall's scheme,
// take its newer scheme or remove the hall from the event; coordinators read it.
@Component({
  selector: 'app-venue-event-layout-page',
  imports: [EventLayoutWorkspaceComponent],
  templateUrl: './venue-event-layout.page.html',
})
export class VenueEventLayoutPage implements UnsavedChanges {
  private readonly workspace = viewChild.required(EventLayoutWorkspaceComponent);
  private readonly api = inject(VenuesApi);

  // Bound from the route.
  readonly venueId = input.required<string>();
  readonly eventId = input.required<string>();
  readonly layoutId = input.required<string>();

  // The venue and the account's role in it, resolved by the portal route; the API checks the role again.
  readonly venue = input.required<VenueSummary>({ alias: 'workspace' });
  protected readonly canManage = computed(() => this.venue().role === 'owner');
  protected readonly client = computed(() => this.api.eventLayout(this.venueId(), this.eventId()));
  protected readonly eventLink = computed(() => ['/venues', this.venueId(), 'events', this.eventId()]);

  hasUnsavedChanges(): boolean {
    return this.workspace().hasUnsavedChanges();
  }
}
