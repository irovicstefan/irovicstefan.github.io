import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/material/material-defaults';

export const errorRoutes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    providers: [provideMaterialDefaults()],
    loadComponent: () => import('./pages/navigation-error/navigation-error.page').then(({ NavigationErrorPage }) => NavigationErrorPage),
  },
];
