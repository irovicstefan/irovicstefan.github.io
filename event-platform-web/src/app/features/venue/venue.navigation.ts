import { NavigationItem } from '../../core/layout/navigation.types';

// The venue section of the account's navigation (plan 8.2, 14.2, 16.7.2), under /venues/:venueId.
// Coordinators do not manage the team, so they do not see it.
export const venueNavigation: readonly NavigationItem[] = [
  { labelKey: 'navigation.dashboard', icon: 'space_dashboard', path: '', planned: true },
  { labelKey: 'navigation.events', icon: 'event', path: 'events' },
  { labelKey: 'navigation.venueTeam', icon: 'group', path: 'team', roles: ['owner'] },
  { labelKey: 'navigation.halls', icon: 'table_restaurant', path: 'halls' },
  { labelKey: 'navigation.staff', icon: 'badge', path: 'staff', planned: true },
  { labelKey: 'navigation.venueProfile', icon: 'storefront', path: 'profile' },
];
