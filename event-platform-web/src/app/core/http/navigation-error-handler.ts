import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ErrorHandler, inject } from '@angular/core';
import { NavigationError, RedirectCommand, Router } from '@angular/router';
import { ApiProblemDetails, getApiProblemDetails, isApiProblemDetails } from './api-problem-details';

const navigationFailureStateKey = 'navigationFailure';
const chunkReloadStorageKey = 'event-platform-chunk-reload';
const chunkReloadGuardMs = 10_000;

export interface NavigationFailure {
  readonly retryUrl: string;
  readonly httpStatus: number | null;
  readonly problem: ApiProblemDetails | null;
}

// Redirects failed navigations (e.g. a resolver or lazy chunk that failed) to the error page
// and passes the failure through navigation state, so the URL stays clean.
export function handleNavigationError(error: NavigationError): RedirectCommand | undefined {
  if (isChunkLoadError(error.error) && reloadOnce(error.url)) {
    return undefined;
  }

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

// Browsers report a missing lazy chunk with these messages (Chromium, Firefox, Safari).
function isChunkLoadError(error: unknown): boolean {
  return error instanceof Error && /dynamically imported module|importing a module script failed/i.test(error.message);
}

// A tab still running an older build asks for lazy chunks that a new deployment replaced.
// Loading the target URL once more fetches the current build. The timestamp guard prevents a
// reload loop when the chunk is genuinely unavailable; the error page is shown instead.
function reloadOnce(url: string): boolean {
  try {
    const lastReload = Number(sessionStorage.getItem(chunkReloadStorageKey));
    if (Date.now() - lastReload < chunkReloadGuardMs) {
      return false;
    }
    sessionStorage.setItem(chunkReloadStorageKey, String(Date.now()));
  } catch {
    return false;
  }

  inject(DOCUMENT).location.assign(url);
  return true;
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
