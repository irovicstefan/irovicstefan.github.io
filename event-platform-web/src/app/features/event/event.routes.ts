import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { isPrototypeEvent, prototypeEvent } from '../../core/prototype/prototype-data';
import { provideVenueTranslations } from '../../core/venues/venue-translations';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { EventsApi } from './data-access/events.api';
import { eventNavigation } from './event.navigation';

// The full URL of the page a route snapshot leads to.
function leafUrl(route: ActivatedRouteSnapshot): string {
  let leaf = route;
  while (leaf.firstChild) leaf = leaf.firstChild;
  return leaf.pathFromRoot.flatMap(({ url }) => url.map(({ path }) => path)).join('/');
}

// The event portal at /events/:eventId, inside the signed-in shell (signed-in.routes.ts). The event is
// resolved on open (its name is shown by the shell), which also checks access before a page is shown.
export const eventRoutes: Routes = [
  {
    path: '',
    // The name is resolved again for another event and when the same URL is reloaded on purpose
    // (after a rename in the settings), not on every navigation inside the portal.
    runGuardsAndResolvers: (from, to) => from.paramMap.get('eventId') !== to.paramMap.get('eventId') || leafUrl(from) === leafUrl(to),
    resolve: {
      workspace: (route: ActivatedRouteSnapshot) => {
        const id = route.paramMap.get('eventId')!;
        return isPrototypeEvent(id) ? { name: prototypeEvent(id).name } : inject(EventsApi).get(id);
      },
    },
    providers: [
      ...provideVenueTranslations(),
      provideFeatureTranslations('eventPortal', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    children: [
      {
        path: 'guests',
        title: 'navigation.guests',
        loadComponent: () => import('./pages/guests/event-guests.page').then(({ EventGuestsPage }) => EventGuestsPage),
      },
      {
        path: 'meals',
        title: 'navigation.meals',
        loadComponent: () => import('./pages/meals/event-meals.page').then(({ EventMealsPage }) => EventMealsPage),
      },
      {
        path: 'seating',
        title: 'navigation.seating',
        loadComponent: () => import('./pages/seating/event-seating.page').then(({ EventSeatingPage }) => EventSeatingPage),
      },
      {
        path: 'settings',
        title: 'navigation.eventSettings',
        loadComponent: () => import('./pages/settings/event-settings.page').then(({ EventSettingsPage }) => EventSettingsPage),
      },
      {
        path: 'publish',
        title: 'navigation.publish',
        loadComponent: () => import('./pages/publish/publish.page').then(({ PublishPage }) => PublishPage),
      },
      ...underConstructionRoutes(eventNavigation, ({ eventId }) => isPrototypeEvent(eventId)),
      // The overview is planned: a real event opens on its team and settings.
      { path: '', pathMatch: 'full', redirectTo: 'settings' },
    ],
  },
];
