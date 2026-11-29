import { Routes } from '@angular/router';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';

// Staff links for reception and kitchen: /s/:staffToken (matched in app.routes.ts). No account;
// the venue coordinator creates the link and its PIN after the event is activated (plan 16.7).
export const staffRoutes: Routes = [
  {
    path: 's/:staffToken',
    title: 'pageTitle.staff',
    providers: [
      provideMaterialDefaults(),
      provideFeatureTranslations('staff', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    loadComponent: () => import('./pages/staff-access/staff-access.page').then(({ StaffAccessPage }) => StaffAccessPage),
  },
];
