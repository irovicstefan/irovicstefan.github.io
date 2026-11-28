import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { navigationErrorTitle } from './navigation-error-messages';

export const errorRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: navigationErrorTitle,
    providers: [provideMaterialDefaults()],
    loadComponent: () => import('./pages/navigation-error/navigation-error.page').then(({ NavigationErrorPage }) => NavigationErrorPage),
  },
];
