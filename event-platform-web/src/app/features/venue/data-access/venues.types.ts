import { VenueRole } from '../../../core/workspaces/workspace.types';

export interface VenueSummary {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly role: VenueRole;
}

export interface EventOrganizer {
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
}

// The handover invitation of an event; its link is shown only once, when it is issued.
export interface PendingInvitation {
  readonly createdAtUtc: string;
  readonly expiresAtUtc: string;
  readonly createdByName: string;
}

// An event of the venue: basics, organizers and the pending owner invitation (no guests before activation).
export interface VenueEvent {
  readonly id: string;
  readonly name: string;
  // "yyyy-MM-dd"
  readonly date: string;
  readonly lifecycle: 'draft' | 'active' | 'completed' | 'cancelled' | 'archived';
  readonly venueId: string;
  readonly venueName: string;
  readonly venueIsActive: boolean;
  readonly createdAtUtc: string;
  readonly organizers: readonly EventOrganizer[];
  readonly ownerInvitation: PendingInvitation | null;
}

// Name and date of a draft, for creating and editing it.
export interface EventDraftRequest {
  readonly name: string;
  readonly date: string;
}

// Returned once, when the link is created; the server keeps only a hash of the token.
export interface OwnerInvitationLink {
  readonly token: string;
  readonly expiresAtUtc: string;
}
