import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthService } from '../../../../core/auth/auth.service';
import { WorkspaceService } from '../../../../core/workspaces/workspace.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';

// Profile: the local account. It is also the start page of an account without memberships, which
// learns here how access is granted: event creation starts at the venue (plan 7.1), so organizers
// get access through an invitation link and venue owners when the platform connects their venue.
@Component({
  selector: 'app-profile-page',
  imports: [EmptyStateComponent, TranslocoDirective],
  templateUrl: './profile.page.html',
})
export class ProfilePage {
  private readonly workspaces = inject(WorkspaceService);

  protected readonly user = inject(AuthService).user;
  private readonly memberships = rxResource({ stream: () => this.workspaces.memberships() });
  // Shown only when memberships are known to be empty; a failed load does not claim "no access".
  protected readonly hasNoAccess = computed(() => {
    if (!this.memberships.hasValue()) {
      return false;
    }
    const { admin, events, venues } = this.memberships.value();
    return !admin && !events.length && !venues.length;
  });
}
