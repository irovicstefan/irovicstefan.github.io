import { DOCUMENT } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, shareReplay, tap, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app-config';

export interface CurrentUser {
  readonly id: string;
  // Missing until the person enters a name after the first sign-in (/login/name); show the email instead.
  readonly displayName: string | null;
  readonly email: string;
  readonly canAccessAdmin: boolean;
}

// The session of the signed-in account (plan 16.8): who is signed in, loaded once and reloaded after
// signing in. The sign-in pages themselves live in features/auth.
@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly document = inject(DOCUMENT);
  private readonly apiUrl = inject(APP_CONFIG).apiUrl;
  private readonly authUrl = `${this.apiUrl}/auth`;
  private readonly currentUser = signal<CurrentUser | null>(null);
  private session: Observable<CurrentUser | null> | null = null;

  readonly user = this.currentUser.asReadonly();

  // Cached until reloadSession(), so guards and pages share one request.
  loadSession(): Observable<CurrentUser | null> {
    this.session ??= this.http.get<CurrentUser>(`${this.authUrl}/me`).pipe(
      catchError((error: unknown) => (error instanceof HttpErrorResponse && error.status === 401 ? of(null) : throwError(() => error))),
      tap((user) => this.currentUser.set(user)),
      shareReplay(1),
    );
    return this.session;
  }

  // After signing in, or when the session turned out to be gone.
  reloadSession(): Observable<CurrentUser | null> {
    this.session = null;
    return this.loadSession();
  }

  // The session ended (401): the next guard asks the API again.
  clearSession(): void {
    this.session = null;
    this.currentUser.set(null);
  }

  // The name others see in teams.
  setDisplayName(displayName: string): Observable<CurrentUser> {
    return this.http.put<CurrentUser>(`${this.authUrl}/me/name`, { displayName }).pipe(
      tap((user) => {
        // The guards read the cached session: it must already have the name.
        this.session = of(user);
        this.currentUser.set(user);
      }),
    );
  }

  // A top-level form POST, not an XHR: the API clears the cookie and redirects the whole page (to
  // returnUrl, or the public start page). The antiforgery token is read only now, because a new
  // sign-in replaces it.
  signOut(returnUrl?: string): void {
    const form = this.document.createElement('form');
    form.method = 'post';
    form.action = `${this.authUrl}/logout`;
    const fields: Record<string, string> = { __RequestVerificationToken: this.antiforgeryToken() };
    if (returnUrl) {
      fields['returnUrl'] = returnUrl;
    }
    for (const [name, value] of Object.entries(fields)) {
      const input = this.document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.append(input);
    }
    // Browsers submit only a form that is in the document.
    form.hidden = true;
    this.document.body.append(form);
    form.submit();
  }

  checkAdminAccess(): Observable<void> {
    return this.http.get<void>(`${this.apiUrl}/admin/access`).pipe(map(() => undefined));
  }

  private antiforgeryToken(): string {
    const cookie = this.document.cookie.split('; ').find((part) => part.startsWith('XSRF-TOKEN='));
    return cookie?.slice('XSRF-TOKEN='.length) ?? '';
  }
}
