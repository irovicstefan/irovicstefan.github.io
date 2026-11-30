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

export interface AdminVenueMember {
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
  readonly role: VenueRole;
  readonly accountIsActive: boolean;
}

export interface AdminVenueDetail {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly isActive: boolean;
  readonly createdAtUtc: string;
  readonly members: readonly AdminVenueMember[];
}

export interface VenueDetailsRequest {
  readonly name: string;
  readonly city: string;
}

export interface CreateVenueRequest extends VenueDetailsRequest {
  readonly ownerUserId: string;
}

export interface CreatedVenue extends CreateVenueRequest {
  readonly id: string;
}
