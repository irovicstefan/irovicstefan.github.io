import { Routes } from '@angular/router';
import { requireAdmin } from '../../core/auth/auth.guard';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { adminNavigation } from './admin.navigation';

// The administration portal at /admin, inside the signed-in shell (signed-in.routes.ts).
export const adminRoutes: Routes = [
  {
    path: '',
    canActivateChild: [requireAdmin],
    providers: [
      provideFeatureTranslations('admin', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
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
          {
            path: ':venueId/halls/:hallId',
            title: 'pageTitle.hallDetail',
            loadComponent: () => import('./pages/hall/admin-hall.page').then(({ AdminHallPage }) => AdminHallPage),
          },
        ],
      },
      {
        path: 'events',
        children: [
          {
            path: '',
            pathMatch: 'full',
            title: 'navigation.events',
            loadComponent: () => import('./pages/events/admin-events.page').then(({ AdminEventsPage }) => AdminEventsPage),
          },
          {
            path: ':eventId',
            title: 'pageTitle.eventDetail',
            loadComponent: () => import('./pages/event/admin-event.page').then(({ AdminEventPage }) => AdminEventPage),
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
      ...underConstructionRoutes(adminNavigation),
    ],
  },
];
