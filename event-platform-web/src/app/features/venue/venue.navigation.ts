import { PortalNavigation } from '../../core/layout/navigation.types';

// Venue portal for restaurants, halls and hotels (plan 8.2, 14.2). Mounted at /venues/:venueId.
export const venueNavigation: PortalNavigation = {
  titleKey: 'portal.venue',
  sections: [
    {
      items: [
        { labelKey: 'navigation.dashboard', icon: 'space_dashboard', path: '' },
        { labelKey: 'navigation.events', icon: 'event', path: 'events' },
      ],
    },
    {
      labelKey: 'navigation.sectionVenue',
      items: [
        { labelKey: 'navigation.halls', icon: 'table_restaurant', path: 'halls' },
        { labelKey: 'navigation.staff', icon: 'badge', path: 'staff' },
        { labelKey: 'navigation.venueProfile', icon: 'storefront', path: 'profile' },
      ],
    },
  ],
};
