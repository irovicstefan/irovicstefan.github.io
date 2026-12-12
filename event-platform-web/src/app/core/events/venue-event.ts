import { StatusBadgeTone } from '../../shared/ui/status-badge/status-badge.component';
import { EventHallSummary } from './layout/event-layout.types';

// Event drafts of partner venues and their handover to the organizer (plan 7.1), shared by the venue
// portal and the admin portal. Contract of /api/venues/{id}/events and /api/admin/events.

export interface EventOrganizer {
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
}

// The handover invitation of an event and the organizer's address; its link is shown only once, when it is issued.
export interface PendingInvitation {
  readonly email: string;
  readonly createdAtUtc: string;
  readonly expiresAtUtc: string;
  readonly createdByName: string;
}

// An event of a venue: basics, its halls, organizers and the pending handover invitation (no guests before activation).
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
  // By name; empty until the venue gives the event a hall.
  readonly halls: readonly EventHallSummary[];
  readonly organizers: readonly EventOrganizer[];
  readonly ownerInvitation: PendingInvitation | null;
}

// Name and date of a draft, for creating and editing it.
export interface EventDraftRequest {
  // Left out when the organizer owns the event: the venue then changes only the date, and a name the
  // organizer changed meanwhile stays.
  readonly name?: string;
  readonly date: string;
  // Creating only: halls of the venue (one, several or all), whose schemes the event copies. Without
  // them the venue's only hall is used; a venue with several halls may choose later.
  readonly hallIds?: readonly string[];
}

// Returned once, when the invitation is sent; the server keeps only a hash of the token. `emailSent` is
// false when the email could not be sent; the invitation is valid anyway.
export interface OwnerInvitationLink {
  readonly email: string;
  readonly token: string;
  readonly expiresAtUtc: string;
  readonly emailSent: boolean;
}

// Same limit as the API (Event.MaxNameLength).
export const eventNameMaxLength = 200;

export type OrganizerState = 'accepted' | 'invited' | 'notInvited';

// Where the event is in the handover to its organizer.
export function organizerState(event: VenueEvent): OrganizerState {
  if (event.organizers.length) return 'accepted';
  return event.ownerInvitation ? 'invited' : 'notInvited';
}

export const organizerStateTone = {
  accepted: 'success',
  invited: 'info',
  notInvited: 'warning',
} as const satisfies Record<OrganizerState, StatusBadgeTone>;
