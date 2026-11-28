import { Location } from '@angular/common';
import { inject } from '@angular/core';
import { ResolveFn, Router } from '@angular/router';
import { readNavigationFailure } from '../../core/http/navigation-error-handler';

export interface ErrorMessageKeys {
  readonly title: string;
  readonly description: string;
}

// Translated message for an HTTP status (null = no HTTP response, e.g. a failed lazy chunk).
export function getErrorMessageKeys(httpStatus: number | null): ErrorMessageKeys {
  switch (httpStatus) {
    case 0:
      return { title: 'navigationError.networkTitle', description: 'navigationError.networkDescription' };
    case 401:
      return { title: 'navigationError.sessionTitle', description: 'navigationError.sessionDescription' };
    case 403:
      return { title: 'navigationError.accessDeniedTitle', description: 'navigationError.accessDeniedDescription' };
    case 404:
      return { title: 'navigationError.notFoundTitle', description: 'navigationError.notFoundDescription' };
    default:
      return { title: 'navigationError.genericTitle', description: 'navigationError.genericDescription' };
  }
}

// Document title of the error page: the same message as its heading. The wildcard route passes
// `data: { status: 404 }`; failed navigations pass their failure in navigation state.
export const navigationErrorTitle: ResolveFn<string> = (route) => {
  const status = route.data['status'];
  if (typeof status === 'number') {
    return getErrorMessageKeys(status).title;
  }

  const failure = readNavigationFailure(inject(Router).currentNavigation()?.extras.state ?? inject(Location).getState());
  return getErrorMessageKeys(failure.httpStatus).title;
};
