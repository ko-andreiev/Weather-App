import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';

/**
 * Why a request failed, as far as the user is concerned:
 * - `offline`: no internet;
 * - `unavailable`: the internet works but the weather service did not answer, answered with an
 *   error, or sent something we could not read.
 */
export type LoadErrorKind = 'offline' | 'unavailable';

/** A small file of this app; any answer to it means the internet works. */
export const CONNECTIVITY_PROBE_URL = 'favicon.ico';

@Service()
export class Connectivity {
  private readonly http = inject(HttpClient);

  /**
   * Classifies an error from `HttpClient` or `httpResource`. A request that reached no server
   * (status 0) is ambiguous: the internet may be down, or only the weather service is
   * unreachable. Then the browser's offline flag decides, and when it claims to be online, a
   * request to this app's own server: if that answers, the problem is the weather service.
   */
  classify(error: unknown): Observable<LoadErrorKind> {
    if (!navigator.onLine) {
      return of('offline');
    }
    if (!(error instanceof HttpErrorResponse) || error.status !== 0) {
      return of('unavailable');
    }
    return this.canReachOwnServer().pipe(map((online) => (online ? 'unavailable' : 'offline')));
  }

  /** Emits `true` if this app's server answers at all (even with an error status). */
  canReachOwnServer(): Observable<boolean> {
    return this.http
      .head(CONNECTIVITY_PROBE_URL, {
        // Skip the HTTP cache and the service worker: only a live answer counts.
        params: { 'ngsw-bypass': 'true' },
        cache: 'no-store',
      })
      .pipe(
        map(() => true),
        catchError((probeError: unknown) =>
          of(probeError instanceof HttpErrorResponse && probeError.status !== 0),
        ),
      );
  }
}
