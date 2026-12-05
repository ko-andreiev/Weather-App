import { HttpErrorResponse } from '@angular/common/http';

/**
 * Why a request failed, as far as the user is concerned:
 * - `offline`: no internet (the browser says so, or the request never reached a server);
 * - `unavailable`: a server answered with an error, or with something we could not read.
 */
export type LoadErrorKind = 'offline' | 'unavailable';

/** Classifies an error from `HttpClient` or `httpResource`. */
export function loadErrorKind(error: unknown, online: boolean = navigator.onLine): LoadErrorKind {
  if (!online || (error instanceof HttpErrorResponse && error.status === 0)) {
    return 'offline';
  }
  return 'unavailable';
}
