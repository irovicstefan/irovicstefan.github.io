import { StatusBadgeTone } from '../../shared/ui/status-badge/status-badge.component';
import { AdminEvent } from './data-access/admin.types';

// Same limit as the API (Event.MaxNameLength).
export const eventNameMaxLength = 200;

export type OrganizerState = 'accepted' | 'invited' | 'notInvited';

// Where the event is in the handover to its organizer (plan 7.1).
export function organizerState(event: AdminEvent): OrganizerState {
  if (event.organizers.length) return 'accepted';
  return event.ownerInvitation ? 'invited' : 'notInvited';
}

export const organizerStateTone = {
  accepted: 'success',
  invited: 'info',
  notInvited: 'warning',
} as const satisfies Record<OrganizerState, StatusBadgeTone>;
