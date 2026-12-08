import { TranslocoService } from '@jsverse/transloco';
import { getApiProblemDetails } from '../../core/http/api-problem-details';

// Problem codes of the sign-in with their own text; others fall back to the server's detail.
const problemKeys: Readonly<Record<string, string>> = {
  INVALID_REQUEST: 'auth.problems.invalidEmail',
  SIGN_IN_CODE_INVALID: 'auth.problems.codeInvalid',
  SIGN_IN_LINK_INVALID: 'auth.problems.linkInvalid',
  SIGN_IN_BOT_CHECK: 'auth.problems.botCheck',
  SIGN_IN_LOCKED: 'auth.problems.locked',
  SIGN_IN_TOO_SOON: 'auth.problems.tooSoon',
  SIGN_IN_RATE_LIMITED: 'auth.problems.rateLimited',
  EMAIL_UNAVAILABLE: 'auth.problems.emailUnavailable',
  ACCOUNT_DISABLED: 'auth.problems.accountDisabled',
};

export function signInProblem(
  error: unknown,
  transloco: TranslocoService,
): { readonly message: string; readonly code?: string; readonly traceId?: string } {
  const problem = getApiProblemDetails(error);
  const key = problem?.code ? problemKeys[problem.code] : undefined;
  return {
    message: key ? transloco.translate(key) : problem?.detail || transloco.translate('navigationError.genericDescription'),
    code: problem?.code,
    // Expected outcomes (a wrong code, a limit) need no trace for support.
    traceId: key ? undefined : problem?.traceId,
  };
}
