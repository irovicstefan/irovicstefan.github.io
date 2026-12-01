import { Route } from '@angular/router';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';

// The profile at /account (plan 16.7.1), inside the signed-in shell (signed-in.routes.ts).
export function accountRoute(): Route {
  return {
    path: 'account',
    title: 'navigation.profile',
    providers: [
      provideFeatureTranslations('account', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    loadComponent: () => import('./pages/profile/profile.page').then(({ ProfilePage }) => ProfilePage),
  };
}
