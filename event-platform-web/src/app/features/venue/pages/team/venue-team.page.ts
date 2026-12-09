import { Component, computed, inject, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { isPrototypeVenue } from '../../../../core/prototype/prototype-data';
import { TeamManagerComponent } from '../../../../core/teams/team-manager/team-manager.component';
import { venueRoles } from '../../../../core/workspaces/workspace.types';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { VenuesApi } from '../../data-access/venues.api';
import { VenueSummary } from '../../data-access/venues.types';

// The venue team for its owners (plan 8.2 VEN-12): owners and coordinators, invited by email (plan
// 16.9). Coordinators do not manage the team, so their navigation does not show it.
@Component({
  selector: 'app-venue-team-page',
  imports: [EmptyStateComponent, TeamManagerComponent, TranslocoDirective],
  templateUrl: './venue-team.page.html',
})
export class VenueTeamPage {
  private readonly api = inject(VenuesApi);

  // Bound from the route.
  readonly venueId = input.required<string>();
  // The venue and the account's role in it, resolved by the portal route; the API checks the role again.
  readonly venue = input.required<VenueSummary>({ alias: 'workspace' });

  protected readonly isDemo = computed(() => isPrototypeVenue(this.venueId()));
  protected readonly isOwner = computed(() => this.venue().role === 'owner');
  protected readonly team = computed(() => this.api.team(this.venueId()));
  protected readonly roles = venueRoles;
}
