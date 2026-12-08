import { Router, UrlTree } from '@angular/router';

// The sign-in page, returning to `returnUrl` afterwards (the start page needs no parameter).
export function signInUrl(router: Router, returnUrl: string): UrlTree {
  return router.createUrlTree(['/login'], { queryParams: returnUrl && returnUrl !== '/' ? { returnUrl } : {} });
}

// Only a path of this app is followed after signing in.
export function isAppPath(value: string | null | undefined): value is string {
  return !!value && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\');
}
