import { Component, computed, inject, input } from '@angular/core';
import { HallWorkspaceComponent } from '../../../../core/venues/halls/hall-workspace/hall-workspace.component';
import { AdminApi } from '../../data-access/admin.api';

// A hall of any venue for the platform admin (onboarding with the partner, support), with the same
// scheme editor as the venue portal.
@Component({
  selector: 'app-admin-hall-page',
  imports: [HallWorkspaceComponent],
  templateUrl: './admin-hall.page.html',
})
export class AdminHallPage {
  private readonly api = inject(AdminApi);

  // Bound from the route.
  readonly venueId = input.required<string>();
  readonly hallId = input.required<string>();

  protected readonly client = computed(() => this.api.venueHalls(this.venueId()));
  protected readonly listLink = computed(() => ['/admin/venues', this.venueId()]);
}
