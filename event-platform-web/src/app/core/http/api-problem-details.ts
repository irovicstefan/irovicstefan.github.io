import { HttpErrorResponse } from '@angular/common/http';

// RFC 9457 problem details as returned by the API. `code` is a stable, language-independent
// error code the UI can translate (e.g. `TABLE_CAPACITY_EXCEEDED`).
export interface ApiProblemDetails {
  readonly type?: string;
  readonly title: string;
  readonly status: number;
  readonly detail?: string;
  readonly instance?: string;
  readonly code?: string;
  readonly traceId?: string;
  // Rate limits: when the request may be repeated.
  readonly retryAfterSeconds?: number;
  readonly errors?: Readonly<Record<string, readonly string[]>>;
}

export function getApiProblemDetails(error: unknown): ApiProblemDetails | null {
  if (!(error instanceof HttpErrorResponse)) {
    return null;
  }

  return isApiProblemDetails(error.error) ? error.error : null;
}

export function isApiProblemDetails(value: unknown): value is ApiProblemDetails {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value['title'] === 'string' &&
    typeof value['status'] === 'number' &&
    isOptionalString(value['type']) &&
    isOptionalString(value['detail']) &&
    isOptionalString(value['instance']) &&
    isOptionalString(value['code']) &&
    isOptionalString(value['traceId']) &&
    (value['retryAfterSeconds'] === undefined || typeof value['retryAfterSeconds'] === 'number') &&
    (value['errors'] === undefined || isValidationErrors(value['errors']))
  );
}

function isValidationErrors(value: unknown): value is Record<string, readonly string[]> {
  return (
    isRecord(value) &&
    Object.values(value).every((messages) => Array.isArray(messages) && messages.every((message) => typeof message === 'string'))
  );
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
