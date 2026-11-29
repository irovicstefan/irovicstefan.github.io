import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { APP_CONFIG } from '../../../core/config/app-config';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';

export interface EventSummary {
  readonly id: string;
  readonly name: string;
  readonly date: string;
  readonly role: 'owner' | 'editor' | 'viewer';
}

@Service()
export class EventsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(APP_CONFIG).apiUrl}/events`;

  list() {
    return this.http.get<readonly EventSummary[]>(this.url, { context: new HttpContext().set(REQUIRES_SESSION, true) });
  }

  get(eventId: string) {
    return this.http.get<EventSummary>(`${this.url}/${encodeURIComponent(eventId)}`, {
      context: new HttpContext().set(REQUIRES_SESSION, true),
    });
  }
}
