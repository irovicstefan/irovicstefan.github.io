import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { WorkspaceService } from '../../../../core/workspaces/workspace.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';

// The account's venues as a table (one row per venue membership); a row opens the venue portal.
@Component({
  selector: 'app-my-venues-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatTableModule,
    RouterLink,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './my-venues.page.html',
})
export class MyVenuesPage {
  private readonly workspaces = inject(WorkspaceService);

  // Already refreshed by the route resolver; a retry loads again.
  protected readonly memberships = rxResource({ stream: () => this.workspaces.memberships() });
  protected readonly problem = computed(() => getApiProblemDetails(this.memberships.error()));
  protected readonly errorDescriptionKey = computed(() =>
    this.problem()?.code === 'ACCOUNT_DISABLED' ? 'home.accountDisabled' : undefined,
  );
  protected readonly columns = ['name', 'city', 'role'];
  protected readonly rows = computed(() => {
    const venues = this.memberships.hasValue() ? this.memberships.value().venues : [];
    return venues.map((venue) => ({ ...venue, url: `/venues/${venue.id}` }));
  });
}
