import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, catchError, map, of, switchMap, throwError } from 'rxjs';
import { WorkspaceService } from '../workspaces/workspace.service';
import { AuthService } from './auth.service';
import { isAppPath, signInUrl } from './sign-in-url';

// The signed-in area. Without a session the sign-in page opens and returns here afterwards; an account
// without a name enters it first (plan 16.8), so teams always show names.
export const requireSession: CanActivateFn & CanActivateChildFn = (_, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.loadSession().pipe(
    map((user) => {
      if (!user) return signInUrl(router, state.url);
      return user.displayName ? true : router.createUrlTree(['/login/name'], { queryParams: { returnUrl: state.url } });
    }),
  );
};

// The name page: a session is enough.
export const requireSignedIn: CanActivateFn = (_, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.loadSession().pipe(map((user) => (user ? true : signInUrl(router, state.url))));
};

export const requireAdmin: CanActivateFn & CanActivateChildFn = (_, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.checkAdminAccess().pipe(
    switchMap(() => auth.loadSession()),
    map((user): boolean | UrlTree => user !== null),
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        return of(signInUrl(router, state.url));
      }
      return throwError(() => error);
    }),
  );
};

// Landing page: a signed-in account goes straight to its workspace (plan 16.7.2). If the session
// cannot be checked, the public page is shown.
export const redirectSignedIn: CanActivateFn = () => {
  const auth = inject(AuthService);
  const home = startPage();
  return auth.loadSession().pipe(
    switchMap((user) => (user ? home() : of(true))),
    catchError(() => of(true)),
  );
};

// The sign-in pages: an account that is already signed in continues to where it wanted to go.
export const redirectSignedInFromLogin: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const home = startPage();
  return auth.loadSession().pipe(
    catchError(() => of(null)),
    switchMap((user) => {
      if (!user) return of(true);
      const returnUrl = route.queryParamMap.get('returnUrl');
      return isAppPath(returnUrl) ? of(router.parseUrl(returnUrl)) : home();
    }),
  );
};

// Resolves the signed-in start page; called in the guard's injection context, run only when needed.
// If memberships cannot be loaded, the profile shows the error with a retry.
export function startPage(): () => Observable<UrlTree> {
  const router = inject(Router);
  const workspaces = inject(WorkspaceService);
  return () =>
    workspaces.homeUrl().pipe(
      catchError(() => of('/account')),
      map((url) => router.parseUrl(url)),
    );
}
