import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { APP_CONFIG } from '../../../core/config/app-config';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';

export interface VenueSummary {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly role: 'owner' | 'coordinator';
}

@Service()
export class VenuesApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(APP_CONFIG).apiUrl}/venues`;

  get(venueId: string) {
    return this.http.get<VenueSummary>(`${this.url}/${encodeURIComponent(venueId)}`, {
      context: new HttpContext().set(REQUIRES_SESSION, true),
    });
  }
}
