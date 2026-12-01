export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

import { EventRole, VenueRole } from '../../../core/workspaces/workspace.types';

// Contract of GET /api/invitations/{token}. Details only while the invitation is pending. An event
// invitation has `eventRole`, a venue team invitation `venueRole`. `invitedByName` is set for an
// invitation from a team (event collaborators, venue team); the handover from the venue has none.
export interface InvitationPreview {
  readonly status: InvitationStatus;
  readonly expiresAtUtc: string;
  readonly eventName: string | null;
  // "yyyy-MM-dd"
  readonly eventDate: string | null;
  readonly venueName: string | null;
  readonly eventRole: EventRole | null;
  readonly venueRole: VenueRole | null;
  readonly invitedByName: string | null;
}

// Where the account now works: the event or the venue of the invitation.
export interface AcceptedInvitation {
  readonly eventId: string | null;
  readonly venueId: string | null;
}
