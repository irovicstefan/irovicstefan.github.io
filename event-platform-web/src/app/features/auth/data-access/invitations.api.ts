import { HttpClient, HttpContext } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { REQUIRES_SESSION } from '../../../core/auth/session-expired.interceptor';
import { APP_CONFIG } from '../../../core/config/app-config';
import { AcceptedInvitation, InvitationPreview } from './invitation.types';

// Invitation links (/invite/:token). The preview works without an account; accepting needs one.
@Service()
export class InvitationsApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(APP_CONFIG).apiUrl}/invitations`;

  preview(token: string) {
    return this.http.get<InvitationPreview>(`${this.url}/${encodeURIComponent(token)}`);
  }

  accept(token: string) {
    return this.http.post<AcceptedInvitation>(`${this.url}/${encodeURIComponent(token)}/accept`, null, {
      context: new HttpContext().set(REQUIRES_SESSION, true),
    });
  }
}
