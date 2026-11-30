import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { requireSession } from '../../core/auth/auth.guard';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { WorkspaceService } from '../../core/workspaces/workspace.service';
import { accountRoute } from '../account/account.routes';
import { homeNavigation } from './home.navigation';

// The account's own area: /events, /venues and /account (matched in app.routes.ts). Uses the
// portal shell; its navigation is resolved from the current memberships. If they cannot be loaded,
// the navigation stays empty and the page shows the error with a retry.
export const homeRoutes: Routes = [
  {
    path: '',
    canActivateChild: [requireSession],
    resolve: {
      navigation: () =>
        inject(WorkspaceService)
          .memberships(true)
          .pipe(
            map(homeNavigation),
            catchError(() => of(homeNavigation({ admin: false, events: [], venues: [] }))),
          ),
    },
    providers: [
      provideMaterialDefaults(),
      provideFeatureTranslations('home', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    loadComponent: () => import('../../core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    children: [
      {
        path: 'events',
        title: 'navigation.events',
        loadComponent: () => import('./pages/my-events/my-events.page').then(({ MyEventsPage }) => MyEventsPage),
      },
      {
        path: 'venues',
        title: 'navigation.venues',
        loadComponent: () => import('./pages/my-venues/my-venues.page').then(({ MyVenuesPage }) => MyVenuesPage),
      },
      accountRoute(),
    ],
  },
];
