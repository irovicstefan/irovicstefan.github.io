import { Routes } from '@angular/router';
import { requireSession } from './core/auth/auth.guard';
import { AppNavigation } from './core/layout/navigation.types';
import { provideMaterialDefaults } from './core/material/material-defaults';
import { accountRoute } from './features/account/account.routes';
import { adminNavigation } from './features/admin/admin.navigation';
import { eventNavigation } from './features/event/event.navigation';
import { venueNavigation } from './features/venue/venue.navigation';

// Each feature defines its section of the side navigation; the shell shows the sections the account has.
const navigation: AppNavigation = { venue: venueNavigation, event: eventNavigation, admin: adminNavigation };

// The signed-in area (plan 16.7.2): the portals and the profile share one shell and
// one side navigation, so moving between a venue, an event and administration keeps the navigation
// in place. Child paths are full paths (the matcher in app.routes.ts consumes nothing). Portal URLs
// mirror the API surfaces (/api/admin, /api/venues/{id}, /api/events/{id}).
export const signedInRoutes: Routes = [
  {
    path: '',
    canActivateChild: [requireSession],
    providers: [provideMaterialDefaults()],
    loadComponent: () => import('./core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    data: { navigation },
    children: [
      {
        path: 'admin',
        loadChildren: () => import('./features/admin/admin.routes').then(({ adminRoutes }) => adminRoutes),
      },
      // The former venue and event lists (bookmarks): the start page opens the last used workspace.
      { path: 'venues', pathMatch: 'full', redirectTo: '/' },
      {
        path: 'venues/:venueId',
        loadChildren: () => import('./features/venue/venue.routes').then(({ venueRoutes }) => venueRoutes),
      },
      { path: 'events', pathMatch: 'full', redirectTo: '/' },
      {
        path: 'events/:eventId',
        loadChildren: () => import('./features/event/event.routes').then(({ eventRoutes }) => eventRoutes),
      },
      accountRoute(),
    ],
  },
];
