import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { APP_CONFIG } from '../config/app-config';

// Sends the active UI language to our API so server messages and exports use it.
// Requests to other origins are left untouched.
export const acceptLanguageInterceptor: HttpInterceptorFn = (request, next) => {
  const { apiUrl } = inject(APP_CONFIG);
  if (!request.url.startsWith(apiUrl) || request.headers.has('Accept-Language')) {
    return next(request);
  }

  const language = inject(TranslocoService).getActiveLang();
  return next(request.clone({ setHeaders: { 'Accept-Language': language } }));
};
