import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { provideEventDraftTranslations } from '../../core/events/event-draft-translations';
import { provideEventLayoutTranslations } from '../../core/events/layout/event-layout-translations';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { isPrototypeVenue, prototypeEvent } from '../../core/prototype/prototype-data';
import { confirmLeavingUnsaved } from '../../core/routing/unsaved-changes.guard';
import { provideVenueTranslations } from '../../core/venues/venue-translations';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { VenuesApi } from './data-access/venues.api';
import { VenueSummary } from './data-access/venues.types';
import { venueNavigation } from './venue.navigation';

// The venue portal at /venues/:venueId, inside the signed-in shell (signed-in.routes.ts). The venue
// and the account's role in it are resolved on open, which also checks access before a page is shown;
// the shell shows its name and every page gets it as the `workspace` input. The prototype venue
// ("demo") is shown as its owner sees it.
export const venueRoutes: Routes = [
  {
    path: '',
    resolve: {
      workspace: (route: ActivatedRouteSnapshot): VenueSummary | ReturnType<VenuesApi['get']> => {
        const id = route.paramMap.get('venueId')!;
        return isPrototypeVenue(id) ? { id, name: prototypeEvent('demo').venue, city: '', role: 'owner' } : inject(VenuesApi).get(id);
      },
    },
    providers: [
      provideEventDraftTranslations(),
      provideEventLayoutTranslations(),
      ...provideVenueTranslations(),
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
          {
            path: ':eventId/layouts/:layoutId',
            title: 'pageTitle.eventLayout',
            canDeactivate: [confirmLeavingUnsaved],
            loadComponent: () =>
              import('./pages/venue-event-layout/venue-event-layout.page').then(({ VenueEventLayoutPage }) => VenueEventLayoutPage),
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
            canDeactivate: [confirmLeavingUnsaved],
            loadComponent: () => import('./pages/hall/venue-hall.page').then(({ VenueHallPage }) => VenueHallPage),
          },
        ],
      },
      {
        path: 'profile',
        title: 'navigation.venueProfile',
        canDeactivate: [confirmLeavingUnsaved],
        loadComponent: () => import('./pages/profile/venue-profile.page').then(({ VenueProfilePage }) => VenueProfilePage),
      },
      {
        path: 'team',
        title: 'navigation.venueTeam',
        loadComponent: () => import('./pages/team/venue-team.page').then(({ VenueTeamPage }) => VenueTeamPage),
      },
      ...underConstructionRoutes(venueNavigation, ({ venueId }) => isPrototypeVenue(venueId)),
      // The dashboard is planned: a real venue opens on its events.
      { path: '', pathMatch: 'full', redirectTo: 'events' },
    ],
  },
];
