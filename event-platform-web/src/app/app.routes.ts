import { Routes } from '@angular/router';
import { exactPaths, firstSegmentIn } from './core/routing/url-matchers';

// Applications and URLs (docs/ARCHITECTURE.md, plan 16.7). One Angular app, one lazy route group
// per area. Portal URLs mirror the API surfaces (/api/admin, /api/venues/{id}, /api/events/{id}).
// Paths are English and carry no language; the language is chosen on the page.
export const routes: Routes = [
  // Public product site: /, /privacy, /terms
  {
    matcher: firstSegmentIn('', 'privacy', 'terms'),
    loadChildren: () => import('./features/public/public.routes').then(({ publicRoutes }) => publicRoutes),
  },
  // Account access: /login, /register, /forgot-password, /invite/:token
  {
    matcher: firstSegmentIn('login', 'register', 'forgot-password', 'invite'),
    loadChildren: () => import('./features/auth/auth.routes').then(({ authRoutes }) => authRoutes),
  },
  // Guests, no account: /e/:publicToken (shared guest page), /i/:invitationToken (phase 2)
  {
    matcher: firstSegmentIn('e', 'i'),
    loadChildren: () => import('./features/guest/guest.routes').then(({ guestRoutes }) => guestRoutes),
  },
  // Venue staff, no account: /s/:staffToken (reception or kitchen link, protected by a PIN)
  {
    matcher: firstSegmentIn('s'),
    loadChildren: () => import('./features/staff/staff.routes').then(({ staffRoutes }) => staffRoutes),
  },
  // The account's own area, in the portal shell like every signed-in page: /events and /venues
  // (lists of the account's events and venues) and /account (profile). Exact paths, so these
  // never take the portal routes below (/events/:eventId, /venues/:venueId).
  {
    matcher: exactPaths('events', 'venues', 'account'),
    loadChildren: () => import('./features/home/home.routes').then(({ homeRoutes }) => homeRoutes),
  },
  // Portals
  {
    path: 'events/:eventId',
    loadChildren: () => import('./features/event/event.routes').then(({ eventRoutes }) => eventRoutes),
  },
  {
    path: 'venues/:venueId',
    loadChildren: () => import('./features/venue/venue.routes').then(({ venueRoutes }) => venueRoutes),
  },
  {
    path: 'admin',
    loadChildren: () => import('./features/admin/admin.routes').then(({ adminRoutes }) => adminRoutes),
  },
  // Development reference of the shared UI (linked from the admin portal).
  {
    path: 'design-system',
    title: 'navigation.designSystem',
    loadChildren: () => import('./features/design-system/design-system.routes').then(({ designSystemRoutes }) => designSystemRoutes),
  },
  {
    path: 'error',
    loadChildren: () => import('./features/errors/errors.routes').then(({ errorRoutes }) => errorRoutes),
  },
  {
    path: '**',
    data: { status: 404 },
    loadChildren: () => import('./features/errors/errors.routes').then(({ errorRoutes }) => errorRoutes),
  },
];
