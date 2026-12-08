import { VenueProfileRequest } from '../../../core/venues/venue-profile';
import { EventRole, VenueRole } from '../../../core/workspaces/workspace.types';
import { TeamInvitationLink, TeamMember } from '../../../shared/ui/team-table/team.types';

export interface AdminUser {
  readonly id: string;
  readonly displayName: string;
  readonly email: string;
  readonly isActive: boolean;
  readonly isAdmin: boolean;
  // Active memberships.
  readonly venueCount: number;
  readonly eventCount: number;
}

export interface AdminUserVenue {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly role: VenueRole;
  readonly venueIsActive: boolean;
}

export interface AdminUserEvent {
  readonly id: string;
  readonly name: string;
  readonly date: string;
  readonly role: EventRole;
}

export interface AdminUserDetail {
  readonly id: string;
  readonly displayName: string;
  readonly email: string;
  readonly isActive: boolean;
  readonly isAdmin: boolean;
  readonly createdAtUtc: string;
  // Missing only for an account that never finished a sign-in.
  readonly lastSignInAtUtc: string | null;
  readonly venues: readonly AdminUserVenue[];
  readonly events: readonly AdminUserEvent[];
}

export interface AdminVenueOwner {
  readonly id: string;
  readonly displayName: string;
  readonly email: string;
}

export interface AdminVenue {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly isActive: boolean;
  readonly createdAtUtc: string;
  readonly owners: readonly AdminVenueOwner[];
  // Addresses of pending owner invitations, e.g. of a new venue whose owner has not accepted yet.
  readonly pendingOwnerEmails: readonly string[];
}

export interface AdminVenueDetail {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly isActive: boolean;
  readonly createdAtUtc: string;
  // Events that are not deleted; a venue with events can be deactivated but not deleted.
  readonly eventCount: number;
  readonly address: string | null;
  readonly phone: string | null;
  readonly email: string | null;
  readonly description: string | null;
  readonly arrivalInfo: string | null;
}

export interface VenueDetailsRequest {
  readonly name: string;
  readonly city: string;
}

// Name and city plus the profile the venue owners also maintain (VEN-01).
export interface UpdateVenueRequest extends VenueDetailsRequest, VenueProfileRequest {}

// The owner is given by email (plan 16.9).
export interface CreateVenueRequest extends VenueDetailsRequest {
  readonly ownerEmail: string;
}

// The account with `ownerEmail` became the owner at once and was notified (`ownerAdded`), or an owner
// invitation was sent to that address. `emailSent` is false when that email could not be sent.
export interface CreatedVenue extends CreateVenueRequest {
  readonly id: string;
  readonly ownerAdded: boolean;
  readonly emailSent: boolean;
}

// Adding someone to a venue team by email: an existing account joins at once (`member`), any other
// address gets an invitation (`invitation`); exactly one is set. `emailSent` covers either email.
export type VenueTeamAddition =
  | { readonly member: TeamMember<VenueRole>; readonly invitation: null; readonly emailSent: boolean }
  | { readonly member: null; readonly invitation: TeamInvitationLink<VenueRole>; readonly emailSent: boolean };

export interface AdminEventOrganizer {
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
}

// An event draft of a partner venue: basics, organizers and the pending owner invitation.
export interface AdminEvent {
  readonly id: string;
  readonly name: string;
  // "yyyy-MM-dd"
  readonly date: string;
  readonly lifecycle: 'draft' | 'active' | 'completed' | 'cancelled' | 'archived';
  readonly venueId: string;
  readonly venueName: string;
  readonly venueIsActive: boolean;
  readonly createdAtUtc: string;
  readonly organizers: readonly AdminEventOrganizer[];
  readonly ownerInvitation: {
    readonly email: string;
    readonly createdAtUtc: string;
    readonly expiresAtUtc: string;
    readonly createdByName: string;
  } | null;
}

// Name and date of a draft, for editing it.
export interface EventDraftRequest {
  readonly name: string;
  readonly date: string;
}

export interface CreateEventRequest extends EventDraftRequest {
  readonly venueId: string;
}

// Returned once, when the invitation is sent; the server keeps only a hash of the token. `emailSent` is
// false when the email could not be sent; the invitation is valid anyway.
export interface OwnerInvitationLink {
  readonly email: string;
  readonly token: string;
  readonly expiresAtUtc: string;
  readonly emailSent: boolean;
}
