import { HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn } from '@angular/router';
import { catchError, map, of, switchMap, throwError } from 'rxjs';
import { AuthService } from './auth.service';

export const requireSession: CanActivateFn & CanActivateChildFn = (_, state) => {
  const auth = inject(AuthService);
  return auth.loadSession().pipe(
    map((user) => {
      if (user) {
        return true;
      }
      auth.signIn(state.url);
      return false;
    }),
  );
};

export const requireAdmin: CanActivateFn & CanActivateChildFn = (_, state) => {
  const auth = inject(AuthService);
  return auth.checkAdminAccess().pipe(
    switchMap(() => auth.loadSession()),
    map((user) => user !== null),
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        auth.signIn(state.url);
        return of(false);
      }
      return throwError(() => error);
    }),
  );
};
