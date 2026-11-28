import { PortalNavigation } from '../../core/layout/navigation.types';

// Event portal for organizers (plan 8.3–8.11, 14.2). Mounted at /events/:eventId.
// Later the items follow the event's enabled modules (e.g. no Seating for free seating).
export const eventNavigation: PortalNavigation = {
  titleKey: 'portal.event',
  sections: [
    {
      items: [{ labelKey: 'navigation.overview', icon: 'space_dashboard', path: '' }],
    },
    {
      labelKey: 'navigation.sectionPlanning',
      items: [
        { labelKey: 'navigation.guests', icon: 'group', path: 'guests' },
        { labelKey: 'navigation.seating', icon: 'table_restaurant', path: 'seating' },
        { labelKey: 'navigation.meals', icon: 'restaurant', path: 'meals' },
        { labelKey: 'navigation.timeline', icon: 'schedule', path: 'timeline' },
        { labelKey: 'navigation.information', icon: 'info', path: 'information' },
      ],
    },
    {
      labelKey: 'navigation.sectionGuestPage',
      items: [
        { labelKey: 'navigation.appearance', icon: 'palette', path: 'appearance' },
        { labelKey: 'navigation.publish', icon: 'qr_code_2', path: 'publish' },
      ],
    },
  ],
  footerItems: [{ labelKey: 'navigation.eventSettings', icon: 'settings', path: 'settings' }],
};
