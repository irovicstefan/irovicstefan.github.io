import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { isAppPath } from '../../core/auth/sign-in-url';
import { WorkspaceService } from '../../core/workspaces/workspace.service';
import { SignedIn } from './data-access/sign-in.types';

// Where a fresh session goes (plan 16.8): the name first when the account has none, then back to where
// the sign-in was asked from, else the start page. Call in an injection context; the returned function
// runs after a successful check. The sign-in pages leave the history, so Back does not return to them.
export function afterSignIn(): (signedIn: SignedIn) => void {
  const auth = inject(AuthService);
  const router = inject(Router);
  const workspaces = inject(WorkspaceService);
  return ({ returnUrl, needsName }) => {
    const target = isAppPath(returnUrl) ? returnUrl : null;
    auth
      .reloadSession()
      .pipe(
        switchMap(() => {
          if (needsName) return of(router.createUrlTree(['/login/name'], { queryParams: target ? { returnUrl: target } : {} }));
          // The start page loads the memberships again, so a just accepted invitation counts.
          return target
            ? of(router.parseUrl(target))
            : workspaces.homeUrl().pipe(
                catchError(() => of('/account')),
                map((url) => router.parseUrl(url)),
              );
        }),
      )
      .subscribe((url) => void router.navigateByUrl(url, { replaceUrl: true }));
  };
}
