import { Routes } from '@angular/router';
import { requireAdmin } from '../../core/auth/auth.guard';
import { provideMaterialDefaults } from '../../core/material/material-defaults';
import { underConstructionRoutes } from '../under-construction/under-construction.routes';
import { adminNavigation } from './admin.navigation';

export const adminRoutes: Routes = [
  {
    path: '',
    canActivateChild: [requireAdmin],
    providers: [provideMaterialDefaults()],
    loadComponent: () => import('../../core/layout/app-shell/app-shell.component').then(({ AppShellComponent }) => AppShellComponent),
    data: { navigation: adminNavigation },
    children: underConstructionRoutes(adminNavigation),
  },
];
