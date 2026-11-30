import { Routes } from '@angular/router';
import { requireAdmin } from '../../core/auth/auth.guard';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { accountRoute } from '../account/account.routes';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { adminNavigation } from './admin.navigation';

export const adminRoutes: Routes = [
  {
    path: '',
    canActivateChild: [requireAdmin],
    providers: [
      provideMaterialDefaults(),
      provideFeatureTranslations('admin', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    loadComponent: () => import('../../core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    data: { navigation: adminNavigation },
    children: [
      {
        path: 'venues',
        children: [
          {
            path: '',
            pathMatch: 'full',
            title: 'navigation.venues',
            loadComponent: () => import('./pages/venues/admin-venues.page').then(({ AdminVenuesPage }) => AdminVenuesPage),
          },
          {
            path: ':venueId',
            title: 'pageTitle.venueDetail',
            loadComponent: () => import('./pages/venue/admin-venue.page').then(({ AdminVenuePage }) => AdminVenuePage),
          },
        ],
      },
      {
        path: 'users',
        children: [
          {
            path: '',
            pathMatch: 'full',
            title: 'navigation.users',
            loadComponent: () => import('./pages/users/admin-users.page').then(({ AdminUsersPage }) => AdminUsersPage),
          },
          {
            path: ':userId',
            title: 'pageTitle.userDetail',
            loadComponent: () => import('./pages/user/admin-user.page').then(({ AdminUserPage }) => AdminUserPage),
          },
        ],
      },
      accountRoute(),
      ...underConstructionRoutes(adminNavigation),
    ],
  },
];
