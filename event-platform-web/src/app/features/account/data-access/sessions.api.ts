import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { APP_CONFIG } from '../../../core/config/app-config';

// "Sign out everywhere else" (plan 16.8): ends every session of the account except this one.
@Service()
export class SessionsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(APP_CONFIG).apiUrl}/auth/sessions`;

  revokeOthers() {
    return this.http.delete<void>(this.url, { context: new HttpContext().set(REQUIRES_SESSION, true) });
  }
}
