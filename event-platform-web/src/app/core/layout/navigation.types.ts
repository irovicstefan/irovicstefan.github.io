// The side navigation of the signed-in area (plan 16.7.2): one list for the whole account, with a
// section per kind of workspace the account works in, always in the same order, then the profile.

export type WorkspaceKind = 'venue' | 'event' | 'admin';

export interface NavigationItem {
  readonly labelKey: string;
  // Material Symbols icon name, e.g. 'group' (rendered with <mat-icon [svgIcon]>).
  readonly icon: string;
  // Relative to the workspace root (/venues/:venueId, /events/:eventId, /admin; '' is its start
  // page), or absolute when it starts with '/'.
  readonly path: string;
  // Not built yet: shown and opened only in the prototype venue and events, so a real workspace never
  // leads to a placeholder (underConstructionRoutes).
  readonly planned?: boolean;
  // Only for these roles in the workspace; every role when missing.
  readonly roles?: readonly string[];
}

// The pages of every kind of workspace, each defined by its feature. Passed to AppShellComponent
// through route `data: { navigation }`.
export type AppNavigation = Readonly<Record<WorkspaceKind, readonly NavigationItem[]>>;

// A section as shown: the pages of one kind, for the selected venue or event.
export interface NavigationSection {
  readonly kind: WorkspaceKind;
  // The kind, e.g. "Venue".
  readonly labelKey: string;
  // The selected venue or event (user data); none for administration.
  readonly name?: string;
  readonly links: readonly NavigationLink[];
}

export interface NavigationLink {
  readonly labelKey: string;
  readonly icon: string;
  // Absolute URL.
  readonly url: string;
  // Active only on this exact URL (a workspace's start page), not on the pages below it.
  readonly exact: boolean;
}

// The header's workspace switcher (app-context-switcher): every place the account works, in groups.
export interface ContextSwitcher {
  readonly groups: readonly ContextSwitcherGroup[];
}

export interface ContextSwitcherGroup {
  // Heading, e.g. "Venues"; a group without one follows a divider (e.g. Administration).
  readonly labelKey?: string;
  readonly items: readonly ContextSwitcherItem[];
}

export interface ContextSwitcherItem {
  // A resource name (user data) or, for fixed places like "All events", a translation key.
  readonly label?: string;
  readonly labelKey?: string;
  // Secondary text, e.g. the city or the date; shown with the full name on hover and searched.
  readonly detail?: string;
  // Absolute URL.
  readonly url: string;
  // The current place; its label is shown on the button.
  readonly selected: boolean;
}
