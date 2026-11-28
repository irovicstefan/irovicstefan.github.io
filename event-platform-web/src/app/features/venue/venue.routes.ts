import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { venueNavigation } from './venue.navigation';

export const venueRoutes: Routes = [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    loadComponent: () => import('../../core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    data: { navigation: venueNavigation },
    children: [...underConstructionRoutes(venueNavigation), { path: '**', redirectTo: '' }],
  },
];
