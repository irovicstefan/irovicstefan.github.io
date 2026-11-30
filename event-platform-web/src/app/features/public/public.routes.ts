import { Routes } from '@angular/router';
import { redirectSignedIn } from '../../core/auth/auth.guard';
import { provideFeatureTranslations } from '../../core/i18n/i18n.config';
import { provideMaterialDefaults } from '../../core/material/material-defaults';

const underConstruction = () =>
  import('../under-construction/under-construction.page').then(({ UnderConstructionPage }) => UnderConstructionPage);

// Public product site: /, /privacy, /terms (matched in app.routes.ts).
export const publicRoutes: Routes = [
  {
    path: '',
    providers: [
      provideMaterialDefaults(),
      provideFeatureTranslations('public', {
        en: () => import('./i18n/en').then(({ default: translation }) => translation),
        'sr-Latn': () => import('./i18n/sr-Latn').then(({ default: translation }) => translation),
      }),
    ],
    loadComponent: () =>
      import('./components/public-layout/public-layout.component').then(({ PublicLayoutComponent }) => PublicLayoutComponent),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'pageTitle.landing',
        canActivate: [redirectSignedIn],
        loadComponent: () => import('./pages/landing/landing.page').then(({ LandingPage }) => LandingPage),
      },
      { path: 'privacy', title: 'pageTitle.privacy', loadComponent: underConstruction },
      { path: 'terms', title: 'pageTitle.terms', loadComponent: underConstruction },
    ],
  },
];
