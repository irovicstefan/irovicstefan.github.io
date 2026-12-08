export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';

import { EventRole, VenueRole } from '../../../core/workspaces/workspace.types';

// Contract of GET /api/invitations/{token}. Details only while the invitation is pending. An event
// invitation has `eventRole`, a venue team invitation `venueRole`. `invitedByName` is set for an
// invitation from a team (event collaborators, venue team); the handover from the venue has none.
// Only the account with the invited address may accept it (plan 16.9): `maskedEmail` hints at that
// address ("a•••@gmail.com"), and `forCurrentAccount` says whether the signed-in account may accept
// it (null without a session).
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
  readonly maskedEmail: string | null;
  readonly forCurrentAccount: boolean | null;
}

// Where the account now works: the event or the venue of the invitation.
export interface AcceptedInvitation {
  readonly eventId: string | null;
  readonly venueId: string | null;
}
