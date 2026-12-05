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
import { API_TIMEOUT_MS } from '../../core/api-timeout';
import { City } from '../../core/city.model';
import { LoadErrorKind } from '../../core/connectivity';

/** Everything the search UI shows. `query` is the normalized text that was searched. */
export type SearchState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading'; readonly query: string }
  | { readonly status: 'results'; readonly query: string; readonly cities: readonly City[] }
  | { readonly status: 'empty'; readonly query: string }
  | { readonly status: 'error'; readonly query: string; readonly failure: LoadErrorKind };

export const IDLE: SearchState = { status: 'idle' };

/** Wait this long after the last keystroke before searching. */
export const SEARCH_DEBOUNCE_MS = 300;

/**
 * Open-Meteo returns nothing for one character, exact matches for two and fuzzy matches from
 * three, so two is the shortest query worth sending.
 */
export const MIN_QUERY_LENGTH = 2;

/**
 * Open-Meteo sometimes hangs without answering. Give up after this long and explain why
 * (no internet or the service), instead of loading forever. Same limit as the city page.
 */
export const SEARCH_TIMEOUT_MS = API_TIMEOUT_MS;

export interface SearchOptions {
  readonly debounceMs?: number;
  readonly minLength?: number;
  readonly timeoutMs?: number;
  /** A query to search right away, without the debounce, e.g. restored from the URL. */
  readonly initialQuery?: string;
  /** Tells "no internet" from "the service failed", e.g. `Connectivity.classify`. */
  readonly classify: (error: unknown) => Observable<LoadErrorKind>;
}

/**
 * Turns raw input text into search UI states.
 *
 * - Input is normalized (trimmed, inner whitespace collapsed), debounced, and repeated values
 *   are dropped, so typing "Київ " after "Київ" sends nothing.
 * - Queries shorter than `minLength` go back to `idle` without a request.
 * - `switchMap` cancels the request for an older query, so a slow stale response never
 *   replaces the results for what the user typed last.
 * - A request with no answer within `timeoutMs` fails like any other error.
 * - Errors are explained by `classify` (offline or service unavailable).
 * - `initialQuery` is searched immediately; typing the same text again sends nothing.
 * - Each emission of `retries` repeats the current query (for the "Спробувати ще" button).
 * - Errors become an `error` state instead of ending the stream, so search keeps working.
 */
export function citySearchStates(
  queries: Observable<string>,
  retries: Observable<unknown>,
  search: (query: string) => Observable<readonly City[]>,
  options: SearchOptions,
): Observable<SearchState> {
  const {
    debounceMs = SEARCH_DEBOUNCE_MS,
    minLength = MIN_QUERY_LENGTH,
    timeoutMs = SEARCH_TIMEOUT_MS,
    classify,
  } = options;
  const initialQuery = normalizeQuery(options.initialQuery ?? '');

  const attempt = (query: string): Observable<SearchState> =>
    search(query).pipe(
      timeout({ first: timeoutMs }),
      map((cities): SearchState =>
        cities.length > 0 ? { status: 'results', query, cities } : { status: 'empty', query },
      ),
      catchError((error: unknown) =>
        classify(error).pipe(map((failure): SearchState => ({ status: 'error', query, failure }))),
      ),
      startWith<SearchState>({ status: 'loading', query }),
    );

  return queries.pipe(
    map(normalizeQuery),
    debounceTime(debounceMs),
    (typed) => (initialQuery ? typed.pipe(startWith(initialQuery)) : typed),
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
