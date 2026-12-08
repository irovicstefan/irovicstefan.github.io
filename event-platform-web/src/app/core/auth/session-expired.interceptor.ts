import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { signInUrl } from './sign-in-url';
import { AuthService } from './auth.service';

export const REQUIRES_SESSION = new HttpContextToken(() => false);

// A request that needs a session got 401 (expired, signed out elsewhere, account deactivated): the
// sign-in page opens and brings the person back to the same page.
export const sessionExpiredInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.context.get(REQUIRES_SESSION)) {
    return next(request);
  }

  const auth = inject(AuthService);
  const router = inject(Router);
  return next(request).pipe(
    tap({
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          auth.clearSession();
          const navigation = router.currentNavigation();
          void router.navigateByUrl(signInUrl(router, navigation ? router.serializeUrl(navigation.extractedUrl) : router.url));
        }
      },
    }),
  );
};
