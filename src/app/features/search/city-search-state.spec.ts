import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { TestScheduler } from 'rxjs/testing';
import { City } from '../../core/city.model';
import {
  IDLE,
  SearchOptions,
  SearchState,
  citySearchStates,
  normalizeQuery,
} from './city-search-state';

const KYIV: City = {
  id: 703448,
  name: 'Київ',
  admin1: 'Місто Київ',
  country: 'Україна',
  countryCode: 'UA',
  latitude: 50.45466,
  longitude: 30.5238,
  timezone: 'Europe/Kyiv',
};
const KYIV_MYKOLAIV: City = { ...KYIV, id: 707860, admin1: 'Миколаївська область' };

const OFFLINE = new HttpErrorResponse({ status: 0, statusText: 'Unknown Error' });
const SERVER_ERROR = new HttpErrorResponse({ status: 503, statusText: 'Service Unavailable' });

// Marble time: 1 frame = 1 ms. Short times keep the diagrams readable.
const OPTIONS: SearchOptions = {
  debounceMs: 3,
  minLength: 2,
  timeoutMs: 50,
  // Stands in for Connectivity.classify: no HTTP answer = offline.
  classify: (error) =>
    of(error instanceof HttpErrorResponse && error.status === 0 ? 'offline' : 'unavailable'),
};

const loading = (query: string): SearchState => ({ status: 'loading', query });
const results = (query: string, cities: readonly City[]): SearchState => ({
  status: 'results',
  query,
  cities,
});
const empty = (query: string): SearchState => ({ status: 'empty', query });
const failed = (query: string, failure: 'offline' | 'unavailable'): SearchState => ({
  status: 'error',
  query,
  failure,
});

describe('citySearchStates', () => {
  let scheduler: TestScheduler;

  beforeEach(() => {
    scheduler = new TestScheduler((actual, expected) => expect(actual).toEqual(expected));
  });

  /** Records every query sent to the API with its virtual time. */
  function recordingSearch(responses: Record<string, Observable<readonly City[]>>) {
    const calls: [number, string][] = [];
    const search = (query: string) => {
      calls.push([scheduler.now(), query]);
      return responses[query];
    };
    return { calls, search };
  }

  it('searches once the user stops typing (debounce)', () => {
    scheduler.run(({ cold, hot, expectObservable }) => {
      const { calls, search } = recordingSearch({ Київ: cold('--a|', { a: [KYIV] }) });
      const queries = hot('a-b-c-----', { a: 'Ки', b: 'Киї', c: 'Київ' });

      expectObservable(citySearchStates(queries, hot(''), search, OPTIONS)).toBe('-------l-r', {
        l: loading('Київ'),
        r: results('Київ', [KYIV]),
      });
      scheduler.flush();
      expect(calls).toEqual([[7, 'Київ']]);
    });
  });

  it('sends nothing for queries shorter than the minimum and shows the idle hint', () => {
    scheduler.run(({ hot, expectObservable }) => {
      const { calls, search } = recordingSearch({});
      const queries = hot('a----b----', { a: 'К', b: '   ' });

      expectObservable(citySearchStates(queries, hot(''), search, OPTIONS)).toBe('---i----i-', {
        i: IDLE,
      });
      scheduler.flush();
      expect(calls).toEqual([]);
    });
  });

  it('goes back to idle when the field is cleared', () => {
    scheduler.run(({ cold, hot, expectObservable }) => {
      const { search } = recordingSearch({ Київ: cold('a|', { a: [KYIV] }) });
      const queries = hot('a-----b', { a: 'Київ', b: '' });

      expectObservable(citySearchStates(queries, hot(''), search, OPTIONS)).toBe('---(lr)--i', {
        l: loading('Київ'),
        r: results('Київ', [KYIV]),
        i: IDLE,
      });
    });
  });

  it('normalizes whitespace and skips a repeated query', () => {
    scheduler.run(({ cold, hot, expectObservable }) => {
      const { calls, search } = recordingSearch({ 'Нью Йорк': cold('a|', { a: [KYIV] }) });
      const queries = hot('a-----b', { a: ' Нью   Йорк', b: 'Нью Йорк ' });

      expectObservable(citySearchStates(queries, hot(''), search, OPTIONS)).toBe('---(lr)', {
        l: loading('Нью Йорк'),
        r: results('Нью Йорк', [KYIV]),
      });
      scheduler.flush();
      expect(calls).toEqual([[3, 'Нью Йорк']]);
    });
  });

  it('never lets a slow response for an older query replace newer results', () => {
    scheduler.run(({ cold, hot, expectObservable, expectSubscriptions }) => {
      const slow = cold('----------a|', { a: [KYIV_MYKOLAIV] });
      const fast = cold('--a|', { a: [KYIV] });
      const { search } = recordingSearch({ Ки: slow, Київ: fast });
      const queries = hot('a----b', { a: 'Ки', b: 'Київ' });

      expectObservable(citySearchStates(queries, hot(''), search, OPTIONS)).toBe(
        '---l----m-r------',
        { l: loading('Ки'), m: loading('Київ'), r: results('Київ', [KYIV]) },
      );
      // The request for "Ки" is cancelled when "Київ" is searched.
      expectSubscriptions(slow.subscriptions).toBe('---^----!');
    });
  });

  it('shows "nothing found" for an empty result', () => {
    scheduler.run(({ cold, hot, expectObservable }) => {
      const { search } = recordingSearch({ zzzqqq: cold('-a|', { a: [] }) });
      const queries = hot('a', { a: 'zzzqqq' });

      expectObservable(citySearchStates(queries, hot(''), search, OPTIONS)).toBe('---le', {
        l: loading('zzzqqq'),
        e: empty('zzzqqq'),
      });
    });
  });

  it.each([
    ['offline', OFFLINE],
    ['unavailable', SERVER_ERROR],
  ] as const)('turns an error into a %s state and keeps searching', (failure, error) => {
    scheduler.run(({ cold, hot, expectObservable }) => {
      const { search } = recordingSearch({
        Київ: cold('-#', undefined, error),
        Kyiv: cold('-a|', { a: [KYIV] }),
      });
      const queries = hot('a-----b', { a: 'Київ', b: 'Kyiv' });

      expectObservable(citySearchStates(queries, hot(''), search, OPTIONS)).toBe('---le----mr', {
        l: loading('Київ'),
        e: failed('Київ', failure),
        m: loading('Kyiv'),
        r: results('Kyiv', [KYIV]),
      });
    });
  });

  it('waits for the connectivity check before explaining an error', () => {
    scheduler.run(({ cold, hot, expectObservable }) => {
      const { search } = recordingSearch({ Київ: cold('-#', undefined, OFFLINE) });
      const classify = (error: unknown) => {
        expect(error).toBe(OFFLINE);
        return cold<'unavailable'>('--a|', { a: 'unavailable' });
      };

      expectObservable(
        citySearchStates(hot('a', { a: 'Київ' }), hot(''), search, { ...OPTIONS, classify }),
      ).toBe('---l--e', { l: loading('Київ'), e: failed('Київ', 'unavailable') });
    });
  });

  it('searches the initial query at once, then debounces typing as usual', () => {
    scheduler.run(({ cold, hot, expectObservable }) => {
      const { calls, search } = recordingSearch({
        Київ: cold('a|', { a: [KYIV] }),
        Kyiv: cold('a|', { a: [KYIV] }),
      });
      const queries = hot('--a-----b', { a: 'Київ', b: 'Kyiv' });

      expectObservable(
        citySearchStates(queries, hot(''), search, { ...OPTIONS, initialQuery: ' Київ ' }),
      ).toBe('(lr)-------(mk)', {
        l: loading('Київ'),
        r: results('Київ', [KYIV]),
        m: loading('Kyiv'),
        k: results('Kyiv', [KYIV]),
      });
      scheduler.flush();
      // Typing the restored text again sends nothing.
      expect(calls).toEqual([
        [0, 'Київ'],
        [11, 'Kyiv'],
      ]);
    });
  });

  it('repeats the same query on retry', () => {
    scheduler.run(({ cold, hot, expectObservable }) => {
      let attempt = 0;
      const search = () =>
        attempt++ === 0
          ? cold<readonly City[]>('-#', undefined, OFFLINE)
          : cold('-a|', { a: [KYIV] });
      const queries = hot('a', { a: 'Київ' });
      const retries = hot('--------r');

      expectObservable(citySearchStates(queries, retries, search, OPTIONS)).toBe('---le---lr', {
        l: loading('Київ'),
        e: failed('Київ', 'offline'),
        r: results('Київ', [KYIV]),
      });
    });
  });

  it('gives up on a request that does not answer in time', () => {
    scheduler.run(({ cold, hot, expectObservable }) => {
      const { search } = recordingSearch({ Київ: cold('-') });

      expectObservable(citySearchStates(hot('a', { a: 'Київ' }), hot(''), search, OPTIONS)).toBe(
        '---l 49ms e',
        { l: loading('Київ'), e: failed('Київ', 'unavailable') },
      );
    });
  });
});

describe('normalizeQuery', () => {
  it.each([
    ['  Київ ', 'Київ'],
    ['Нью   Йорк', 'Нью Йорк'],
    ['\tKyiv\n', 'Kyiv'],
    ["Кам'янець", "Кам'янець"],
  ])('%j → %j', (input, expected) => {
    expect(normalizeQuery(input)).toBe(expected);
  });
});
