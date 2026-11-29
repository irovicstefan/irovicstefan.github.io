import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { getApiProblemDetails } from '../../../../core/http/api-problem-details';
import { LanguageService } from '../../../../core/i18n/language.service';
import { EmptyStateComponent } from '../../../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/ui/error-state/error-state.component';
import { LoadingStateComponent } from '../../../../shared/ui/loading-state/loading-state.component';
import { StatusBadgeComponent } from '../../../../shared/ui/status-badge/status-badge.component';
import { EventsApi } from '../../../event/data-access/events.api';
import { VenuesApi } from '../../../venue/data-access/venues.api';

// Signed-in start page: every event and venue the user has a role in (plan 5.1: one person can be
// an event owner and a venue coordinator at the same time).
@Component({
  selector: 'app-my-events-page',
  imports: [
    EmptyStateComponent,
    ErrorStateComponent,
    LoadingStateComponent,
    MatButtonModule,
    MatIconModule,
    RouterLink,
    StatusBadgeComponent,
    TranslocoDirective,
  ],
  templateUrl: './my-events.page.html',
})
export class MyEventsPage {
  private readonly language = inject(LanguageService);
  private readonly auth = inject(AuthService);
  private readonly eventApi = inject(EventsApi);
  private readonly venueApi = inject(VenuesApi);

  protected readonly resources = rxResource({ stream: () => forkJoin({ events: this.eventApi.list(), venues: this.venueApi.list() }) });
  protected readonly problem = computed(() => getApiProblemDetails(this.resources.error()));
  protected readonly errorDescriptionKey = computed(() => {
    switch (this.problem()?.code) {
      case 'AUTH_REQUIRED':
        return 'navigationError.sessionDescription';
      case 'ACCESS_DENIED':
        return 'navigationError.accessDeniedDescription';
      case 'ACCOUNT_DISABLED':
        return 'home.myEvents.accountDisabled';
      default:
        return undefined;
    }
  });
  protected readonly canAccessAdmin = computed(() => this.auth.user()?.canAccessAdmin === true);
  protected readonly venues = computed(() => (this.resources.hasValue() ? this.resources.value().venues : []));

  protected readonly eventRows = computed(() => {
    const format = new Intl.DateTimeFormat(this.language.active(), { dateStyle: 'long', timeZone: 'UTC' });
    const events = this.resources.hasValue() ? this.resources.value().events : [];
    return events.map((event) => ({ ...event, dateLabel: format.format(new Date(event.date)) }));
  });
}
