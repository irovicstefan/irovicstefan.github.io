import { TranslocoService } from '@jsverse/transloco';
import { getApiProblemDetails } from '../../core/http/api-problem-details';
import { StatusBadgeTone } from '../../shared/ui/status-badge/status-badge.component';
import { VenueEvent } from './data-access/venues.types';

// Same limit as the API (Event.MaxNameLength).
export const eventNameMaxLength = 200;

// API error codes with their own text in the venue catalog (venuePortal.problems.*).
const translatedCodes = new Set(['EVENT_HAS_OWNER', 'RESOURCE_NOT_FOUND', 'ACCESS_DENIED']);

// Message for a failed request: translated by code, otherwise the server detail.
export function venueProblemMessage(error: unknown, transloco: TranslocoService): string {
  const problem = getApiProblemDetails(error);
  if (problem?.code && translatedCodes.has(problem.code)) {
    return transloco.translate(`venuePortal.problems.${problem.code}`);
  }
  return problem?.detail || transloco.translate('navigationError.genericDescription');
}

export type OrganizerState = 'accepted' | 'invited' | 'notInvited';

// Where the event is in the handover to its organizer (plan 7.1).
export function organizerState(event: VenueEvent): OrganizerState {
  if (event.organizers.length) return 'accepted';
  return event.ownerInvitation ? 'invited' : 'notInvited';
}

export const organizerStateTone = {
  accepted: 'success',
  invited: 'info',
  notInvited: 'warning',
} as const satisfies Record<OrganizerState, StatusBadgeTone>;
