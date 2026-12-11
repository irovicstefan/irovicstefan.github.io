import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { APP_CONFIG } from '../../../core/config/app-config';

export type TeamKind = 'venue' | 'event';

// The account's own memberships (plan 16.9): leaving a venue or event team. The API refuses the last
// active owner (409 VENUE_LAST_OWNER / EVENT_LAST_OWNER) with a translated explanation.
@Service()
export class MembershipsApi {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = inject(APP_CONFIG).apiUrl;

  leave(kind: TeamKind, id: string) {
    return this.http.delete<void>(`${this.apiUrl}/${kind}s/${id}/membership`, {
      context: new HttpContext().set(REQUIRES_SESSION, true),
    });
  }
}
