import {
  AppNavigation,
  ContextSwitcher,
  ContextSwitcherItem,
  NavigationItem,
  NavigationSection,
  WorkspaceKind,
} from '../layout/navigation.types';
import { isPrototypeEvent, isPrototypeVenue } from '../prototype/prototype-data';
import { EventMembership, LastUsed, Memberships, WorkspacePlace } from './workspace.types';

// The navigation of the signed-in area (plan 16.7.2), built from where the account works and where
// it is: a side navigation section per kind of workspace and the header switcher that selects the
// venue and event those sections point to.

export interface WorkspaceContext {
  // Missing until loaded, or when loading failed: the current place is shown anyway, so a portal
  // never loses its navigation.
  readonly memberships?: Memberships;
  readonly place?: WorkspacePlace;
  // The current venue's or event's name, resolved by its portal route. Also covers a place that is
  // not a membership (the prototype at /events/demo).
  readonly placeName?: string;
  readonly lastUsed: LastUsed;
  // "yyyy-MM-dd", to put upcoming events first.
  readonly today: string;
}

const sectionLabelKeys: Record<WorkspaceKind, string> = { venue: 'portal.venue', event: 'portal.event', admin: 'portal.admin' };

// The place of a signed-in page from its URL segments.
export function placeOf([first, id]: readonly string[]): WorkspacePlace | undefined {
  if (first === 'admin') {
    return { kind: 'admin' };
  }
  if (first === 'venues' && id) {
    return { kind: 'venue', id };
  }
  if (first === 'events' && id) {
    return { kind: 'event', id };
  }
  return undefined;
}

// Always venue, event, administration; a section exists only for a kind of access the account has
// (or the current place). The venue and event sections point to the current one, else the last used,
// else the first. Planned pages are listed only for the prototype venue and events, and pages for
// certain roles only to those roles (all pages while the role is unknown).
export function navigationSections(navigation: AppNavigation, context: WorkspaceContext): readonly NavigationSection[] {
  const venues = context.memberships?.venues ?? [];
  const events = context.memberships?.events ?? [];
  const venue = selected('venue', venues, context);
  const event = selected('event', upcomingFirst(events, context.today), context);
  const admin = context.memberships?.admin || context.place?.kind === 'admin';

  const section = (
    kind: WorkspaceKind,
    root: string,
    name: string | undefined,
    shows: (item: NavigationItem) => boolean,
  ): NavigationSection => ({
    kind,
    labelKey: sectionLabelKeys[kind],
    name,
    links: navigation[kind].filter(shows).map(({ labelKey, icon, path }) => ({
      labelKey,
      icon,
      url: path.startsWith('/') ? path : [root, path].filter(Boolean).join('/'),
      exact: path === '',
    })),
  });
  const shows =
    (prototype: boolean, role?: string) =>
    ({ planned, roles }: NavigationItem): boolean =>
      (!planned || prototype) && (!roles || !role || roles.includes(role));

  return [
    ...(venue
      ? [
          section(
            'venue',
            `/venues/${venue.id}`,
            venue.name,
            isPrototypeVenue(venue.id) ? shows(true, 'owner') : shows(false, venues.find(({ id }) => id === venue.id)?.role),
          ),
        ]
      : []),
    ...(event
      ? [
          section(
            'event',
            `/events/${event.id}`,
            event.name,
            shows(isPrototypeEvent(event.id), events.find(({ id }) => id === event.id)?.role),
          ),
        ]
      : []),
    ...(admin ? [section('admin', '/admin', undefined, shows(false))] : []),
  ];
}

// Every place the account works: its venues, its events (upcoming first) and administration. None
// only for an account that works nowhere.
export function contextSwitcher(context: WorkspaceContext, formatDate: (date: string) => string): ContextSwitcher | undefined {
  const { memberships, place } = context;
  const events = upcomingFirst(memberships?.events ?? [], context.today);
  const isCurrent = (kind: 'venue' | 'event', id: string) => place?.kind === kind && place.id === id;

  const venueItems = (memberships?.venues ?? []).map(({ id, name, city }): ContextSwitcherItem => ({
    label: name,
    detail: city,
    url: `/venues/${id}`,
    selected: isCurrent('venue', id),
  }));
  const eventItems = events.map(({ id, name, date }): ContextSwitcherItem => ({
    label: name,
    detail: formatDate(date),
    url: `/events/${id}`,
    selected: isCurrent('event', id),
  }));
  const groups = [
    { labelKey: 'header.venues', items: [...currentOutsideMemberships('venue', venueItems, context), ...venueItems] },
    {
      labelKey: 'header.events',
      items: [...currentOutsideMemberships('event', eventItems, context), ...eventItems],
    },
    {
      items:
        memberships?.admin || place?.kind === 'admin'
          ? [{ labelKey: 'portal.admin', url: '/admin', selected: place?.kind === 'admin' }]
          : [],
    },
  ].filter(({ items }) => items.length);

  return groups.length ? { groups } : undefined;
}

// Upcoming events by date, then past ones, the most recent first.
export function upcomingFirst(events: readonly EventMembership[], today: string): readonly EventMembership[] {
  const byDate = [...events].sort((a, b) => a.date.localeCompare(b.date));
  return [...byDate.filter(({ date }) => date >= today), ...byDate.filter(({ date }) => date < today).reverse()];
}

function selected(
  kind: 'venue' | 'event',
  list: readonly { readonly id: string; readonly name: string }[],
  { place, placeName, lastUsed }: WorkspaceContext,
): { readonly id: string; readonly name?: string } | undefined {
  if (place?.kind === kind) {
    return { id: place.id, name: placeName ?? list.find(({ id }) => id === place.id)?.name };
  }
  const lastId = kind === 'venue' ? lastUsed.venueId : lastUsed.eventId;
  return list.find(({ id }) => id === lastId) ?? list[0];
}

// The current venue or event when it is not one of the memberships (a prototype, or a membership
// that ended meanwhile), so the switcher still names the current place.
function currentOutsideMemberships(
  kind: 'venue' | 'event',
  items: readonly ContextSwitcherItem[],
  { place, placeName }: WorkspaceContext,
): readonly ContextSwitcherItem[] {
  if (place?.kind !== kind || !placeName || items.some(({ selected }) => selected)) {
    return [];
  }
  return [{ label: placeName, url: `/${kind}s/${place.id}`, selected: true }];
}
