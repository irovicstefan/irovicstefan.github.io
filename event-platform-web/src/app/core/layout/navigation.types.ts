// Navigation of one portal (platform admin, venue, event). Each portal passes its own
// PortalNavigation to AppShellComponent through route `data: { navigation }`.
export interface PortalNavigation {
  // Shown next to the product name in the header, e.g. "Event".
  readonly titleKey: string;
  readonly sections: readonly NavigationSection[];
  // Pinned to the bottom of the navigation, e.g. settings.
  readonly footerItems?: readonly NavigationItem[];
}

export interface NavigationSection {
  // Optional heading; the first section usually has none.
  readonly labelKey?: string;
  readonly items: readonly NavigationItem[];
}

export interface NavigationItem {
  readonly labelKey: string;
  // Material Symbols icon name, e.g. 'group' (rendered with <mat-icon [svgIcon]>).
  readonly icon: string;
  // Relative to the portal root ('' is the portal start page), or absolute when it starts with '/'.
  readonly path: string;
}
