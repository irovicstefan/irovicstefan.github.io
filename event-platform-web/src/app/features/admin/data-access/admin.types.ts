import { VenueProfileRequest } from '../../../core/venues/venue-profile';
import { EventRole, VenueRole } from '../../../core/workspaces/workspace.types';

export type SignInMethod = 'google' | 'password' | 'other';

export interface AdminUser {
  readonly id: string;
  readonly displayName: string;
  readonly email: string;
  readonly isActive: boolean;
  readonly isAdmin: boolean;
  readonly signInMethod: SignInMethod;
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
  readonly signInMethod: SignInMethod;
  readonly isActive: boolean;
  readonly isAdmin: boolean;
  readonly createdAtUtc: string;
  readonly lastSignInAtUtc: string;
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

export interface CreateVenueRequest extends VenueDetailsRequest {
  readonly ownerUserId: string;
}

export interface CreatedVenue extends CreateVenueRequest {
  readonly id: string;
}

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
  readonly ownerInvitation: { readonly createdAtUtc: string; readonly expiresAtUtc: string; readonly createdByName: string } | null;
}

// Name and date of a draft, for editing it.
export interface EventDraftRequest {
  readonly name: string;
  readonly date: string;
}

export interface CreateEventRequest extends EventDraftRequest {
  readonly venueId: string;
}

// Returned once, when the link is created; the server keeps only a hash of the token.
export interface OwnerInvitationLink {
  readonly token: string;
  readonly expiresAtUtc: string;
}
