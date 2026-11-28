import { Routes } from '@angular/router';

// Portal URLs mirror the API surfaces (/api/admin, /api/venues/{venueId}, /api/events/{eventId}).
// The public guest page will get its own lightweight route outside the portal shell.
export const routes: Routes = [
  {
    path: 'admin',
    loadChildren: () => import('./features/admin/admin.routes').then(({ adminRoutes }) => adminRoutes),
  },
  {
    path: 'venues/:venueId',
    loadChildren: () => import('./features/venue/venue.routes').then(({ venueRoutes }) => venueRoutes),
  },
  {
    path: 'events/:eventId',
    loadChildren: () => import('./features/event/event.routes').then(({ eventRoutes }) => eventRoutes),
  },
  {
    path: 'design-system',
    title: 'navigation.designSystem',
    loadChildren: () => import('./features/design-system/design-system.routes').then(({ designSystemRoutes }) => designSystemRoutes),
  },
  {
    path: 'error',
    title: 'navigationError.genericTitle',
    loadChildren: () => import('./features/errors/errors.routes').then(({ errorRoutes }) => errorRoutes),
  },
  // Temporary start page until sign-in decides where a user lands.
  { path: '', pathMatch: 'full', redirectTo: 'design-system' },
  {
    path: '**',
    title: 'navigationError.notFoundTitle',
    data: { status: 404 },
    loadChildren: () => import('./features/errors/errors.routes').then(({ errorRoutes }) => errorRoutes),
  },
];
