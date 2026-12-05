import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, TimeoutError, catchError, map, of } from 'rxjs';

/**
 * Why a request failed, as far as the user is concerned:
 * - `offline`: no internet;
 * - `unavailable`: the internet works but the weather service did not answer, answered with an
 *   error, or sent something we could not read.
 */
export type LoadErrorKind = 'offline' | 'unavailable';

/** A small file of this app; any answer to it means the internet works. */
export const CONNECTIVITY_PROBE_URL = 'favicon.ico';

/** Statuses of a request that may not have reached any server (see `classify`). */
const MAYBE_UNREACHED = new Set([0, 504]);

/**
 * How long the probe may take. On a network that drops packets it would otherwise hang, and
 * the page would keep loading. No answer in time counts as no internet. The probe is a tiny
 * HEAD request to this app's own host, so a working connection answers well within this.
 */
export const PROBE_TIMEOUT_MS = 3_000;

@Service()
export class Connectivity {
  private readonly http = inject(HttpClient);

  /**
   * Classifies an error from `HttpClient` or `httpResource`. A request that reached no server
   * is ambiguous: the internet may be down, or only the weather service is unreachable. Then
   * the browser's offline flag decides, and when it claims to be online, a request to this
   * app's own server: if that answers, the problem is the weather service.
   *
   * "Reached no server" is status 0 (also a request that timed out), 504 (the service worker
   * answers 504 for any request it passes on that fails, including Open-Meteo requests while
   * offline) or an RxJS `timeout()`. A real 504 or a slow Open-Meteo still ends as
   * `unavailable`, because the probe then succeeds.
   */
  classify(error: unknown): Observable<LoadErrorKind> {
    if (!navigator.onLine) {
      return of('offline');
    }
    if (!mayNotHaveReachedServer(error)) {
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
        timeout: PROBE_TIMEOUT_MS,
      })
      .pipe(
        map(() => true),
        catchError((probeError: unknown) =>
          of(probeError instanceof HttpErrorResponse && probeError.status !== 0),
        ),
      );
  }
}

function mayNotHaveReachedServer(error: unknown): boolean {
  return (
    error instanceof TimeoutError ||
    (error instanceof HttpErrorResponse && MAYBE_UNREACHED.has(error.status))
  );
}
