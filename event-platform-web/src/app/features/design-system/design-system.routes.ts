import { Routes } from '@angular/router';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';

export const designSystemRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    providers: [
      provideMaterialDefaults(),
      provideFeatureTranslations('designSystem', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    loadComponent: () => import('./pages/design-system/design-system.page').then(({ DesignSystemPage }) => DesignSystemPage),
  },
];
