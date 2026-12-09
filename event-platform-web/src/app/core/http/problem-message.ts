import { TranslocoService } from '@jsverse/transloco';
import { getApiProblemDetails } from './api-problem-details';

// What to tell the person after a failed change: the API's `detail`, which is already in their language
// and specific to the problem `code`, or a generic text when there is none (no connection, a proxy
// error). Load failures use `common.loadFailed` in the template the same way.
export function problemMessage(error: unknown, transloco: TranslocoService): string {
  return getApiProblemDetails(error)?.detail || transloco.translate('common.actionFailed');
}
