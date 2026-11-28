import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { eventNavigation } from './event.navigation';

export const eventRoutes: Routes = [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    loadComponent: () => import('../../core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    data: { navigation: eventNavigation },
    children: [...underConstructionRoutes(eventNavigation), { path: '**', redirectTo: '' }],
  },
];
