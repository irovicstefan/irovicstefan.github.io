// Contract of GET /api/events and GET /api/venues (the account's memberships).
export type EventRole = 'owner' | 'editor' | 'viewer';
export type VenueRole = 'owner' | 'coordinator';

export interface EventMembership {
  readonly id: string;
  readonly name: string;
  readonly date: string;
  readonly role: EventRole;
}

export interface VenueMembership {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly role: VenueRole;
}

export interface Memberships {
  readonly admin: boolean;
  readonly events: readonly EventMembership[];
  readonly venues: readonly VenueMembership[];
}

// A portal the account can open. `url` is the portal root and identifies the workspace.
export type Workspace =
  | { readonly kind: 'admin'; readonly url: string }
  | { readonly kind: 'venue'; readonly url: string; readonly venue: VenueMembership }
  | { readonly kind: 'event'; readonly url: string; readonly event: EventMembership };
