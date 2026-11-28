import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandler, inject } from '@angular/core';
import { NavigationError, RedirectCommand, Router } from '@angular/router';
import { ApiProblemDetails, getApiProblemDetails, isApiProblemDetails } from './api-problem-details';

const navigationFailureStateKey = 'navigationFailure';

export interface NavigationFailure {
  readonly retryUrl: string;
  readonly httpStatus: number | null;
  readonly problem: ApiProblemDetails | null;
}

// Redirects failed navigations (e.g. a resolver or lazy chunk that failed) to the error page
// and passes the failure through navigation state, so the URL stays clean.
export function handleNavigationError(error: NavigationError): RedirectCommand | undefined {
  if (!(error.error instanceof HttpErrorResponse)) {
    inject(ErrorHandler).handleError(error.error);
  }

  if (error.url.startsWith('/error')) {
    return undefined;
  }

  const router = inject(Router);
  const httpError = error.error instanceof HttpErrorResponse ? error.error : null;
  const failure: NavigationFailure = {
    retryUrl: error.url.startsWith('/') ? error.url : '/',
    httpStatus: httpError?.status ?? null,
    problem: getApiProblemDetails(error.error),
  };

  return new RedirectCommand(router.parseUrl('/error'), {
    replaceUrl: true,
    state: { [navigationFailureStateKey]: failure },
  });
}

export function readNavigationFailure(state: unknown): NavigationFailure {
  if (!isRecord(state)) {
    return defaultNavigationFailure;
  }

  const failure = state[navigationFailureStateKey];
  return isNavigationFailure(failure) ? failure : defaultNavigationFailure;
}

const defaultNavigationFailure: NavigationFailure = {
  retryUrl: '/',
  httpStatus: null,
  problem: null,
};

function isNavigationFailure(value: unknown): value is NavigationFailure {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['retryUrl'] === 'string' &&
    (typeof value['httpStatus'] === 'number' || value['httpStatus'] === null) &&
    (value['problem'] === null || isApiProblemDetails(value['problem']))
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
