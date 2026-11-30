import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router, UrlTree } from '@angular/router';
import { Observable, catchError, map, of, switchMap, throwError } from 'rxjs';
import { WorkspaceService } from '../workspaces/workspace.service';
import { AuthService } from './auth.service';

export const requireSession: CanActivateFn & CanActivateChildFn = (_, state) => {
  const auth = inject(AuthService);
  return auth.loadSession().pipe(
    map((user) => {
      if (user) {
        return true;
      }
      auth.signIn(state.url);
      return false;
    }),
  );
};

export const requireAdmin: CanActivateFn & CanActivateChildFn = (_, state) => {
  const auth = inject(AuthService);
  return auth.checkAdminAccess().pipe(
    switchMap(() => auth.loadSession()),
    map((user) => user !== null),
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        auth.signIn(state.url);
        return of(false);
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

// /login and /register show a page only for a sign-in error (?code=...). Otherwise a signed-in
// account goes to its workspace and everyone else continues to Auth0 without an extra click.
// When the page was opened directly, its history entry is replaced so Back from Auth0 does not
// bounce here again; after an in-app link the previous page stays in the history.
export const continueSignIn: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const openedDirectly = !inject(Router).navigated;
  const home = startPage();
  return auth.loadSession().pipe(
    catchError(() => of(null)),
    switchMap((user) => {
      if (user) {
        return home();
      }
      if (route.queryParamMap.has('code')) {
        return of(true);
      }
      auth.signIn(route.queryParamMap.get('returnUrl') ?? undefined, {
        signUp: route.data['mode'] === 'register',
        replace: openedDirectly,
      });
      return of(false);
    }),
  );
};

// Resolves the signed-in start page; called in the guard's injection context, run only when needed.
// If memberships cannot be loaded, the profile shows the error with a retry.
function startPage(): () => Observable<UrlTree> {
  const router = inject(Router);
  const workspaces = inject(WorkspaceService);
  return () =>
    workspaces.homeUrl().pipe(
      catchError(() => of('/account')),
      map((url) => router.parseUrl(url)),
    );
}
