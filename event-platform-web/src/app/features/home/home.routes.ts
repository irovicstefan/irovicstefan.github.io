import { Routes } from '@angular/router';
import { requireSession } from '../../core/auth/auth.guard';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';

// Signed-in pages outside a portal: /events, /events/new, /account (matched in app.routes.ts).
export const homeRoutes: Routes = [
  {
    path: '',
    canActivateChild: [requireSession],
    providers: [
      provideMaterialDefaults(),
      provideFeatureTranslations('home', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    loadComponent: () =>
      import('../../core/layout/simple-shell/simple-shell.component').then(({ SimpleShellComponent }) => SimpleShellComponent),
    children: [
      {
        path: 'events',
        pathMatch: 'full',
        title: 'pageTitle.myEvents',
        loadComponent: () => import('./pages/my-events/my-events.page').then(({ MyEventsPage }) => MyEventsPage),
      },
      {
        path: 'events/new',
        title: 'pageTitle.newEvent',
        loadComponent: () => import('./pages/new-event/new-event.page').then(({ NewEventPage }) => NewEventPage),
      },
      {
        path: 'account',
        title: 'pageTitle.account',
        loadComponent: () =>
          import('../under-construction/under-construction.page').then(({ UnderConstructionPage }) => UnderConstructionPage),
      },
    ],
  },
];
