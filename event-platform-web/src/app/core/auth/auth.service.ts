import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Observable, catchError, of, shareReplay, tap, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';
import { LanguageService } from '../i18n/language.service';

export interface CurrentUser {
  readonly id: string;
  readonly displayName: string;
  readonly email: string;
  readonly canAccessAdmin: boolean;
}

@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly language = inject(LanguageService);
  private readonly apiUrl = inject(APP_CONFIG).apiUrl;
  private readonly authUrl = `${this.apiUrl}/auth`;
  private readonly currentUser = signal<CurrentUser | null>(null);
  private redirecting = false;

  readonly user = this.currentUser.asReadonly();
  readonly logoutUrl = `${this.authUrl}/logout`;

  private readonly session = this.http.get<CurrentUser>(`${this.authUrl}/me`).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        return of(null);
      }
      return throwError(() => error);
    }),
    tap((user) => this.currentUser.set(user)),
    shareReplay(1),
  );

  loadSession(): Observable<CurrentUser | null> {
    return this.redirecting ? of(null) : this.session;
  }

  loginUrl(returnUrl?: string, signUp = false): string {
    const query = new URLSearchParams({ lang: this.language.active() });
    if (returnUrl) {
      query.set('returnUrl', returnUrl);
    }
    if (signUp) {
      query.set('intent', 'signup');
    }
    return `${this.authUrl}/login?${query}`;
  }

  // `replace` drops the current history entry, so Back from Auth0 does not return to a page that
  // would only redirect to Auth0 again.
  signIn(returnUrl?: string, options: { signUp?: boolean; replace?: boolean } = {}): void {
    if (this.redirecting) {
      return;
    }
    this.redirecting = true;
    this.currentUser.set(null);
    const url = this.loginUrl(returnUrl, options.signUp);
    if (options.replace) {
      this.document.location.replace(url);
    } else {
      this.document.location.assign(url);
    }
  }

  logoutToken(): string {
    const cookie = this.document.cookie.split('; ').find((part) => part.startsWith('XSRF-TOKEN='));
    return cookie?.slice('XSRF-TOKEN='.length) ?? '';
  }

  checkAdminAccess(): Observable<void> {
    return this.http.get<void>(`${this.apiUrl}/admin/access`);
  }
}
