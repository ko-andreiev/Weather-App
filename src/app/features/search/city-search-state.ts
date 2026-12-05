import { HttpErrorResponse } from '@angular/common/http';
import {
  Observable,
  catchError,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  startWith,
  switchMap,
  timeout,
} from 'rxjs';
import { City } from '../../core/city.model';

/**
 * Why a search failed, as the user should hear it: no connection (`offline`), or the geocoding
 * service answered with an error or did not answer in time (`unavailable`).
 */
export type SearchFailure = 'offline' | 'unavailable';

/** Everything the search UI shows. `query` is the normalized text that was searched. */
export type SearchState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading'; readonly query: string }
  | { readonly status: 'results'; readonly query: string; readonly cities: readonly City[] }
  | { readonly status: 'empty'; readonly query: string }
  | { readonly status: 'error'; readonly query: string; readonly failure: SearchFailure };

export const IDLE: SearchState = { status: 'idle' };

/** Wait this long after the last keystroke before searching. */
export const SEARCH_DEBOUNCE_MS = 300;

/**
 * Open-Meteo returns nothing for one character, exact matches for two and fuzzy matches from
 * three, so two is the shortest query worth sending.
 */
export const MIN_QUERY_LENGTH = 2;

/**
 * Open-Meteo sometimes hangs without answering. Give up after this long and say the service
 * does not respond, instead of loading forever.
 */
export const SEARCH_TIMEOUT_MS = 10_000;

export interface SearchOptions {
  readonly debounceMs?: number;
  readonly minLength?: number;
  readonly timeoutMs?: number;
  /** Whether the device reports a network connection. Defaults to `navigator.onLine`. */
  readonly isOnline?: () => boolean;
}

/**
 * Turns raw input text into search UI states.
 *
 * - Input is normalized (trimmed, inner whitespace collapsed), debounced, and repeated values
 *   are dropped, so typing "Київ " after "Київ" sends nothing.
 * - Queries shorter than `minLength` go back to `idle` without a request.
 * - `switchMap` cancels the request for an older query, so a slow stale response never
 *   replaces the results for what the user typed last.
 * - A request with no answer within `timeoutMs` counts as `unavailable`.
 * - Each emission of `retries` repeats the current query (for the "Спробувати ще" button).
 * - Errors become an `error` state instead of ending the stream, so search keeps working.
 */
export function citySearchStates(
  queries: Observable<string>,
  retries: Observable<unknown>,
  search: (query: string) => Observable<readonly City[]>,
  options: SearchOptions = {},
): Observable<SearchState> {
  const {
    debounceMs = SEARCH_DEBOUNCE_MS,
    minLength = MIN_QUERY_LENGTH,
    timeoutMs = SEARCH_TIMEOUT_MS,
    isOnline = () => globalThis.navigator?.onLine ?? true,
  } = options;

  const attempt = (query: string): Observable<SearchState> =>
    search(query).pipe(
      timeout({ first: timeoutMs }),
      map((cities): SearchState =>
        cities.length > 0 ? { status: 'results', query, cities } : { status: 'empty', query },
      ),
      catchError((error: unknown) =>
        of<SearchState>({ status: 'error', query, failure: toFailure(error, isOnline()) }),
      ),
      startWith<SearchState>({ status: 'loading', query }),
    );

  return queries.pipe(
    map(normalizeQuery),
    debounceTime(debounceMs),
    distinctUntilChanged(),
    switchMap((query) =>
      query.length < minLength
        ? of(IDLE)
        : retries.pipe(
            startWith(undefined),
            switchMap(() => attempt(query)),
          ),
    ),
  );
}

/** `"  Нью   Йорк "` → `"Нью Йорк"`. */
export function normalizeQuery(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

/**
 * Status 0 means the request never got an HTTP answer: no network, DNS failure or a blocked
 * host. If the device also says it is offline, that is the clearer message either way.
 */
export function toFailure(error: unknown, online: boolean): SearchFailure {
  if (!online || (error instanceof HttpErrorResponse && error.status === 0)) {
    return 'offline';
  }
  return 'unavailable';
}
