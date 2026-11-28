import { Routes } from '@angular/router';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { adminNavigation } from './admin.navigation';

export const adminRoutes: Routes = [
  {
    path: '',
    providers: [provideMaterialDefaults()],
    loadComponent: () => import('../../core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    data: { navigation: adminNavigation },
    children: [...underConstructionRoutes(adminNavigation), { path: '**', redirectTo: '' }],
  },
];
