import { NavigationItem } from '../../core/layout/navigation.types';

// The event section of the account's navigation for organizers (plan 8.3–8.11, 14.2, 16.7.2), under
// /events/:eventId. Later the items follow the event's enabled modules (e.g. no Seating for free seating).
export const eventNavigation: readonly NavigationItem[] = [
  { labelKey: 'navigation.overview', icon: 'space_dashboard', path: '', planned: true },
  { labelKey: 'navigation.guests', icon: 'group', path: 'guests', planned: true },
  { labelKey: 'navigation.seating', icon: 'table_restaurant', path: 'seating' },
  { labelKey: 'navigation.meals', icon: 'restaurant', path: 'meals', planned: true },
  { labelKey: 'navigation.timeline', icon: 'schedule', path: 'timeline', planned: true },
  { labelKey: 'navigation.information', icon: 'info', path: 'information', planned: true },
  { labelKey: 'navigation.appearance', icon: 'palette', path: 'appearance', planned: true },
  { labelKey: 'navigation.publish', icon: 'qr_code_2', path: 'publish' },
  { labelKey: 'navigation.eventSettings', icon: 'settings', path: 'settings' },
];
