import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, Routes } from '@angular/router';
import { map } from 'rxjs';
import { requireSession } from '../../core/auth/auth.guard';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { isPrototypeEvent, prototypeEvent } from '../../core/prototype/prototype-data';
import { accountRoute } from '../account/account.routes';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { eventNavigation } from './event.navigation';
import { EventsApi } from './data-access/events.api';

export const eventRoutes: Routes = [
  {
    path: '',
    canActivateChild: [requireSession],
    resolve: {
      portalName: (route: ActivatedRouteSnapshot) => {
        const id = route.paramMap.get('eventId')!;
        return isPrototypeEvent(id)
          ? prototypeEvent(id).name
          : inject(EventsApi)
              .get(id)
              .pipe(map(({ name }) => name));
      },
    },
    providers: [
      provideMaterialDefaults(),
      provideFeatureTranslations('eventPortal', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    loadComponent: () => import('../../core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    data: { navigation: eventNavigation },
    children: [
      {
        path: 'publish',
        title: 'navigation.publish',
        loadComponent: () => import('./pages/publish/publish.page').then(({ PublishPage }) => PublishPage),
      },
      accountRoute(),
      ...underConstructionRoutes(eventNavigation),
    ],
  },
];
