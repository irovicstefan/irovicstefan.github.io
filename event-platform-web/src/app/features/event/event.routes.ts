import { Routes } from '@angular/router';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { eventNavigation } from './event.navigation';

export const eventRoutes: Routes = [
  {
    path: '',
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
      ...underConstructionRoutes(eventNavigation),
    ],
  },
];
