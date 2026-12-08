import { Routes } from '@angular/router';
import { firstSegmentIn } from './core/routing/url-matchers';

// Applications and URLs (docs/ARCHITECTURE.md, plan 16.7). One Angular app, one lazy route group
// per area.
// Paths are English and carry no language; the language is chosen on the page.
export const routes: Routes = [
  // Public product site: /, /privacy, /terms
  {
    matcher: firstSegmentIn('', 'privacy', 'terms'),
    loadChildren: () => import('./features/public/public.routes').then(({ publicRoutes }) => publicRoutes),
  },
  // Account access: /login, /login/verify, /login/name, /invite/:token (/register and /forgot-password lead to /login)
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
  // Signed-in area, one shell: /admin, /venues/:venueId, /events/:eventId, /account
  {
    matcher: firstSegmentIn('admin', 'venues', 'events', 'account'),
    loadChildren: () => import('./signed-in.routes').then(({ signedInRoutes }) => signedInRoutes),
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
