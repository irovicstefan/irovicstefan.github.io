import { NavigationItem, PortalNavigation } from '../../core/layout/navigation.types';
import { Memberships } from '../../core/workspaces/workspace.types';

// The account's own area (plan 16.7): one list per kind of workspace the account has, so an
// organizer sees only Events and a restaurant owner only Venues. A row opens that portal.
// The profile is added to the footer by the side navigation, as in every shell.
export function homeNavigation({ admin, events, venues }: Memberships): PortalNavigation {
  const items: NavigationItem[] = [
    ...(events.length ? [{ labelKey: 'navigation.events', icon: 'celebration', path: '/events' }] : []),
    ...(venues.length ? [{ labelKey: 'navigation.venues', icon: 'storefront', path: '/venues' }] : []),
    ...(admin ? [{ labelKey: 'portal.admin', icon: 'admin_panel_settings', path: '/admin' }] : []),
  ];
  return { titleKey: 'portal.home', sections: items.length ? [{ items }] : [] };
}
