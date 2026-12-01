import { Routes } from '@angular/router';
import { NavigationItem } from '../../core/layout/navigation.types';

// Temporary scaffolding: one placeholder route per relative navigation item of a portal.
// When a real feature page exists, declare its route before these in the portal routes
// (the first matching route wins) and later remove the placeholder.
export function underConstructionRoutes(navigation: readonly NavigationItem[]): Routes {
  return navigation
    .filter(({ path }) => !path.startsWith('/'))
    .map(({ path, labelKey }) => ({
      path,
      pathMatch: 'full',
      title: labelKey,
      loadComponent: () => import('./under-construction.page').then(({ UnderConstructionPage }) => UnderConstructionPage),
    }));
}
