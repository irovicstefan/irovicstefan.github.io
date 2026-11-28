import { PortalNavigation } from '../../core/layout/navigation.types';

// Platform admin portal (plan 8.1, 14.2).
export const adminNavigation: PortalNavigation = {
  titleKey: 'portal.admin',
  sections: [
    {
      items: [{ labelKey: 'navigation.dashboard', icon: 'space_dashboard', path: '' }],
    },
    {
      labelKey: 'navigation.sectionPartners',
      items: [
        { labelKey: 'navigation.partners', icon: 'storefront', path: 'partners' },
        { labelKey: 'navigation.layoutTemplates', icon: 'grid_view', path: 'layout-templates' },
      ],
    },
    {
      labelKey: 'navigation.sectionOperations',
      items: [
        { labelKey: 'navigation.events', icon: 'event', path: 'events' },
        { labelKey: 'navigation.users', icon: 'group', path: 'users' },
        { labelKey: 'navigation.payments', icon: 'payments', path: 'payments' },
      ],
    },
  ],
  footerItems: [{ labelKey: 'navigation.designSystem', icon: 'palette', path: '/design-system' }],
};
