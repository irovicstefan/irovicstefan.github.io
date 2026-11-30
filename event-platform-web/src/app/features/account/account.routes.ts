import { Route } from '@angular/router';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';

// Profile as a page of the current shell (plan 16.7): every portal and the account's own area
// include this route, so the profile opens at /admin/account, /venues/:venueId/account,
// /events/:eventId/account or /account and the side navigation stays as it was.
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
