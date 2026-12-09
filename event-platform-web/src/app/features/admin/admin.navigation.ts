import { NavigationItem } from '../../core/layout/navigation.types';

// The administration section of the account's navigation (plan 8.1, 14.2, 16.7.2), under /admin.
export const adminNavigation: readonly NavigationItem[] = [
  { labelKey: 'navigation.dashboard', icon: 'space_dashboard', path: '', planned: true },
  { labelKey: 'navigation.venues', icon: 'storefront', path: 'venues' },
  { labelKey: 'navigation.layoutTemplates', icon: 'grid_view', path: 'layout-templates', planned: true },
  { labelKey: 'navigation.events', icon: 'event', path: 'events' },
  { labelKey: 'navigation.users', icon: 'group', path: 'users' },
  { labelKey: 'navigation.payments', icon: 'payments', path: 'payments', planned: true },
  { labelKey: 'navigation.designSystem', icon: 'palette', path: '/design-system' },
];
