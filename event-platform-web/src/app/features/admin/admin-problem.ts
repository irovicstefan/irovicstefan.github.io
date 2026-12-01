import { TranslocoService } from '@jsverse/transloco';
import { getApiProblemDetails } from '../../core/http/api-problem-details';

// API error codes of admin changes with their own text in the admin catalog (admin.problems.*).
const translatedCodes = new Set([
  'ADMIN_SELF_CHANGE',
  'EVENT_HAS_OWNER',
  'RESOURCE_NOT_FOUND',
  'VENUE_LAST_OWNER',
  'VENUE_MEMBER_UNAVAILABLE',
  'VENUE_HAS_EVENTS',
  'VENUE_UNAVAILABLE',
]);

// Message for a failed admin change: translated by code, otherwise the server detail.
export function adminProblemMessage(error: unknown, transloco: TranslocoService): string {
  const problem = getApiProblemDetails(error);
  if (problem?.code && translatedCodes.has(problem.code)) {
    return transloco.translate(`admin.problems.${problem.code}`);
  }
  return problem?.detail || transloco.translate('navigationError.genericDescription');
}
