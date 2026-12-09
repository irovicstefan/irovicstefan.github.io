import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { debounceTime, distinctUntilChanged, map } from 'rxjs';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { TableFilterComponent } from '../../../../shared/ui/table-filter/table-filter.component';
import { AdminApi } from '../../data-access/admin.api';
import { AdminUser } from '../../data-access/admin.types';

// Filters apply to the loaded search results (up to 25), not to all accounts.
const userFilters = {
  all: () => true,
  admins: (user: AdminUser) => user.isAdmin,
  noAccess: (user: AdminUser) => !user.isAdmin && user.venueCount === 0 && user.eventCount === 0,
  inactive: (user: AdminUser) => !user.isActive,
} satisfies Record<string, (user: AdminUser) => boolean>;

type UserFilter = keyof typeof userFilters;

@Component({
  selector: 'app-admin-users-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatTableModule,
    ReactiveFormsModule,
    RouterLink,
    StatusBadgeComponent,
    TableFilterComponent,
    TranslocoDirective,
  ],
  templateUrl: './admin-users.page.html',
})
export class AdminUsersPage {
  private readonly api = inject(AdminApi);
  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(
    this.search.valueChanges.pipe(
      map((value) => value.trim()),
      debounceTime(250),
      distinctUntilChanged(),
    ),
    {
      initialValue: '',
    },
  );
  protected readonly users = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.api.searchUsers(params),
  });
  // The previous results stay while the next search loads, so typing does not blank the table.
  protected readonly results = linkedSignal<readonly AdminUser[] | undefined, readonly AdminUser[] | undefined>({
    source: () => (this.users.hasValue() && !this.users.isLoading() ? this.users.value() : undefined),
    computation: (loaded, previous) => loaded ?? previous?.value,
  });
  protected readonly problem = computed(() => getApiProblemDetails(this.users.error()));
  protected readonly filters = Object.keys(userFilters) as UserFilter[];
  protected readonly filter = signal<UserFilter>('all');
  protected readonly rows = computed(() => (this.results() ?? []).filter(userFilters[this.filter()]));
  protected readonly columns = ['name', 'access', 'status'];
}
