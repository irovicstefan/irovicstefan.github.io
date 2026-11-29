import { Routes } from '@angular/router';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { venueNavigation } from './venue.navigation';

export const venueRoutes: Routes = [
  {
    path: '',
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
      ...underConstructionRoutes(venueNavigation),
    ],
  },
];
