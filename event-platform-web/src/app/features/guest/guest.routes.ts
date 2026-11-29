import { Routes } from '@angular/router';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';

// Public guest pages: /e/:publicToken and /i/:invitationToken (matched in app.routes.ts).
// Deliberately without provideMaterialDefaults() and the portal shell: no Angular Material here.
export const guestRoutes: Routes = [
  {
    path: '',
    providers: [
      provideFeatureTranslations('guest', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    children: [
      {
        path: 'e/:publicToken',
        title: 'pageTitle.guestPage',
        loadComponent: () => import('./pages/guest-page/guest-page.page').then(({ GuestPagePage }) => GuestPagePage),
      },
      {
        path: 'i/:invitationToken',
        title: 'pageTitle.invitation',
        loadComponent: () => import('./pages/invitation/invitation.page').then(({ InvitationPage }) => InvitationPage),
      },
    ],
  },
];
