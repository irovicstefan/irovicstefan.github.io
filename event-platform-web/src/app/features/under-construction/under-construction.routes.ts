import { CanMatchFn, Params, Routes } from '@angular/router';
import { NavigationItem } from '../../core/layout/navigation.types';

// Temporary scaffolding: a placeholder route per planned navigation item of a portal, matched only in
// the prototype workspaces (`isPrototype` reads the route params), so a real workspace never opens a
// placeholder. When the page is built, declare its route before these in the portal routes (the first
// matching route wins) and drop `planned` from its navigation item.
export function underConstructionRoutes(navigation: readonly NavigationItem[], isPrototype: (params: Params) => boolean): Routes {
  const prototypeOnly: CanMatchFn = (_route, _segments, { params }) => isPrototype(params);
  return navigation
    .filter(({ path, planned }) => planned && !path.startsWith('/'))
    .map(({ path, labelKey }) => ({
      path,
      pathMatch: 'full',
      title: labelKey,
      canMatch: [prototypeOnly],
      loadComponent: () => import('./under-construction.page').then(({ UnderConstructionPage }) => UnderConstructionPage),
    }));
}
