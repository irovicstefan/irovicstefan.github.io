import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { map } from 'rxjs';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { prototypeEvent } from '../../core/prototype/prototype-data';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { venueNavigation } from './venue.navigation';
import { VenuesApi } from './data-access/venues.api';

// The venue portal at /venues/:venueId, inside the signed-in shell (signed-in.routes.ts). The name in
// its navigation section is resolved on open, which also checks access before a page is shown.
export const venueRoutes: Routes = [
  {
    path: '',
    resolve: {
      workspaceName: (route: ActivatedRouteSnapshot) => {
        const id = route.paramMap.get('venueId')!;
        return id === 'demo'
          ? prototypeEvent('demo').venue
          : inject(VenuesApi)
              .get(id)
              .pipe(map(({ name }) => name));
      },
    },
    providers: [
      provideFeatureTranslations('venuePortal', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    children: [
      {
        path: 'events',
        children: [
          {
            path: '',
            pathMatch: 'full',
            title: 'navigation.events',
            loadComponent: () => import('./pages/venue-events/venue-events.page').then(({ VenueEventsPage }) => VenueEventsPage),
          },
          {
            path: ':eventId',
            title: 'pageTitle.eventDetail',
            loadComponent: () => import('./pages/venue-event/venue-event.page').then(({ VenueEventPage }) => VenueEventPage),
          },
        ],
      },
      {
        path: 'halls',
        children: [
          {
            path: '',
            pathMatch: 'full',
            title: 'navigation.halls',
            loadComponent: () => import('./pages/halls/venue-halls.page').then(({ VenueHallsPage }) => VenueHallsPage),
          },
          {
            path: ':hallId',
            title: 'pageTitle.hallDetail',
            loadComponent: () => import('./pages/hall/venue-hall.page').then(({ VenueHallPage }) => VenueHallPage),
          },
        ],
      },
      {
        path: 'profile',
        title: 'navigation.venueProfile',
        loadComponent: () => import('./pages/profile/venue-profile.page').then(({ VenueProfilePage }) => VenueProfilePage),
      },
      {
        path: 'team',
        title: 'navigation.venueTeam',
        loadComponent: () => import('./pages/team/venue-team.page').then(({ VenueTeamPage }) => VenueTeamPage),
      },
      ...underConstructionRoutes(venueNavigation),
    ],
  },
];
