import { NavigationItem } from '../../core/layout/navigation.types';

// The venue section of the account's navigation (plan 8.2, 14.2, 16.7.2), under /venues/:venueId.
export const venueNavigation: readonly NavigationItem[] = [
  { labelKey: 'navigation.dashboard', icon: 'space_dashboard', path: '' },
  { labelKey: 'navigation.events', icon: 'event', path: 'events' },
  { labelKey: 'navigation.venueTeam', icon: 'group', path: 'team' },
  { labelKey: 'navigation.halls', icon: 'table_restaurant', path: 'halls' },
  { labelKey: 'navigation.staff', icon: 'badge', path: 'staff' },
  { labelKey: 'navigation.venueProfile', icon: 'storefront', path: 'profile' },
];
