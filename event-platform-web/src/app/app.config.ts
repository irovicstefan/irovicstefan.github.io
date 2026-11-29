import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { TitleStrategy, provideRouter, withComponentInputBinding, withNavigationErrorHandler } from '@angular/router';
import { routes } from './app.routes';
import { sessionExpiredInterceptor } from './core/auth/session-expired.interceptor';
import { handleNavigationError } from './core/http/navigation-error-handler';
import { acceptLanguageInterceptor } from './core/i18n/accept-language.interceptor';
import { provideAppI18n } from './core/i18n/i18n.config';
import { TranslatedTitleStrategy } from './core/i18n/translated-title.strategy';

// Keep this root config free of Angular Material imports; see core/material/material-defaults.ts.
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withNavigationErrorHandler(handleNavigationError)),
    { provide: TitleStrategy, useClass: TranslatedTitleStrategy },
    provideHttpClient(withInterceptors([acceptLanguageInterceptor, sessionExpiredInterceptor])),
    provideAppI18n(),
  ],
};
