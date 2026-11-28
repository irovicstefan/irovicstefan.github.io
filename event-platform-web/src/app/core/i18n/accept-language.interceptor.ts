import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { APP_CONFIG } from '../config/app-config';

// Sends the active UI language to our API so server messages and exports use it.
// Requests outside the API (other origins, or local paths like /apiary) are left untouched.
export const acceptLanguageInterceptor: HttpInterceptorFn = (request, next) => {
  const { apiUrl } = inject(APP_CONFIG);
  const isApiRequest = request.url === apiUrl || request.url.startsWith(`${apiUrl}/`);
  if (!isApiRequest || request.headers.has('Accept-Language')) {
    return next(request);
  }

  const language = inject(TranslocoService).getActiveLang();
  return next(request.clone({ setHeaders: { 'Accept-Language': language } }));
};
