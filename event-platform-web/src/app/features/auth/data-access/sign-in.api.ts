import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { APP_CONFIG } from '../../../core/config/app-config';
import { CodeSent, SignInOptions, SignedIn } from './sign-in.types';

// Sign-in with a code or link from an email (plan 16.8). A successful check sets the session cookie.
@Service()
export class SignInApi {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(APP_CONFIG).apiUrl}/auth`;

  options() {
    return this.http.get<SignInOptions>(`${this.url}/options`);
  }

  requestCode(email: string, returnUrl: string | null, botToken: string | null) {
    return this.http.post<CodeSent>(`${this.url}/code`, { email, returnUrl, botToken });
  }

  verifyCode(email: string, code: string) {
    return this.http.post<SignedIn>(`${this.url}/code/verify`, { email, code });
  }

  verifyLink(token: string) {
    return this.http.post<SignedIn>(`${this.url}/link/verify`, { token });
  }
}
