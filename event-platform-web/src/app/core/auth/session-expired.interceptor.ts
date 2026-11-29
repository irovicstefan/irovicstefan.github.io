import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { AuthService } from './auth.service';

export const REQUIRES_SESSION = new HttpContextToken(() => false);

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
          const navigation = router.currentNavigation();
          auth.signIn(navigation ? router.serializeUrl(navigation.extractedUrl) : router.url);
        }
      },
    }),
  );
};
