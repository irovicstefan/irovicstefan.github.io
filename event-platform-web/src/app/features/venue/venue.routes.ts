import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { map } from 'rxjs';
import { requireSession } from '../../core/auth/auth.guard';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { prototypeEvent } from '../../core/prototype/prototype-data';
import { accountRoute } from '../account/account.routes';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { venueNavigation } from './venue.navigation';
import { VenuesApi } from './data-access/venues.api';

export const venueRoutes: Routes = [
  {
    path: '',
    canActivateChild: [requireSession],
    resolve: {
      portalName: (route: ActivatedRouteSnapshot) => {
        const id = route.paramMap.get('venueId')!;
        return id === 'demo'
          ? prototypeEvent('demo').venue
          : inject(VenuesApi)
              .get(id)
              .pipe(map(({ name }) => name));
      },
    },
    providers: [
      provideMaterialDefaults(),
      provideFeatureTranslations('venuePortal', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    loadComponent: () => import('../../core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    data: { navigation: venueNavigation },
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
      accountRoute(),
      ...underConstructionRoutes(venueNavigation),
    ],
  },
];
