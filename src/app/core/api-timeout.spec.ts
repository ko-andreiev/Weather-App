import { HttpErrorResponse, provideHttpClient, withFetch } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { TOKYO_RESPONSE } from '../features/city/forecast.fixtures';
import { API_TIMEOUT_MS } from './api-timeout';
import {
  CONNECTIVITY_PROBE_URL,
  Connectivity,
  LoadErrorKind,
  PROBE_TIMEOUT_MS,
} from './connectivity';
import { FORECAST_API_URL, forecastResource } from './forecast-client';
import { GeocodingClient } from './geocoding-client';
import { FakeFetchAnswer, jsonResponse, stubFetch } from './testing/fake-fetch';

/**
 * Requests that never get an answer (a weak or captive network) must fail in time, so the page
 * can show the saved forecast or an error. Runs the real fetch backend against a stubbed
 * `fetch`, with fake time.
 */
describe('requests on a hanging network', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideHttpClient(withFetch())] });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  function settles<T>(promise: Promise<T>): { readonly done: boolean } {
    const state = { done: false };
    promise.then(
      () => (state.done = true),
      () => (state.done = true),
    );
    return state;
  }

  it(`gives up on a city lookup after ${API_TIMEOUT_MS} ms, as a network error`, async () => {
    stubFetch(() => 'hang');
    const lookup = firstValueFrom(TestBed.inject(GeocodingClient).getById(1850147));
    const failed = lookup.catch((error: unknown) => error);
    const state = settles(lookup);

    await vi.advanceTimersByTimeAsync(API_TIMEOUT_MS - 1);
    expect(state.done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const error = await failed;
    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as HttpErrorResponse).status).toBe(0);
  });

  it(`gives up on a forecast after ${API_TIMEOUT_MS} ms`, async () => {
    stubFetch(() => 'hang');
    const forecast = TestBed.runInInjectionContext(() =>
      forecastResource(() => ({ latitude: 35.68, longitude: 139.69 })),
    );
    TestBed.tick();

    await vi.advanceTimersByTimeAsync(API_TIMEOUT_MS - 1);
    expect(forecast.isLoading()).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(forecast.error()).toBeInstanceOf(HttpErrorResponse);
    expect((forecast.error() as HttpErrorResponse).status).toBe(0);
  });

  it('still loads a forecast that answers in time', async () => {
    stubFetch((url) => (url.startsWith(FORECAST_API_URL) ? jsonResponse(TOKYO_RESPONSE) : 'hang'));
    const forecast = TestBed.runInInjectionContext(() =>
      forecastResource(() => ({ latitude: 35.68, longitude: 139.69 })),
    );
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(0);
    expect(forecast.value()?.timezone).toBe('Asia/Tokyo');
  });

  describe('telling no internet from a hanging weather service', () => {
    async function classifyTimeout(probe: FakeFetchAnswer): Promise<LoadErrorKind> {
      stubFetch((url) => (url.includes(CONNECTIVITY_PROBE_URL) ? probe : 'hang'));
      const lookup = firstValueFrom(TestBed.inject(GeocodingClient).getById(1850147)).catch(
        (error: unknown) => error,
      );
      await vi.advanceTimersByTimeAsync(API_TIMEOUT_MS);
      const kind = firstValueFrom(TestBed.inject(Connectivity).classify(await lookup));
      await vi.advanceTimersByTimeAsync(PROBE_TIMEOUT_MS);
      return kind;
    }

    it('says offline when our own server does not answer either', async () => {
      expect(await classifyTimeout('hang')).toBe('offline');
    });

    it('blames the weather service when our own server answers', async () => {
      expect(await classifyTimeout(new Response(null, { status: 200 }))).toBe('unavailable');
    });
  });

  it(`gives up on the probe after ${PROBE_TIMEOUT_MS} ms and counts it as no internet`, async () => {
    stubFetch(() => 'hang');
    const reachable = firstValueFrom(TestBed.inject(Connectivity).canReachOwnServer());
    const state = settles(reachable);

    await vi.advanceTimersByTimeAsync(PROBE_TIMEOUT_MS - 1);
    expect(state.done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(await reachable).toBe(false);
  });
});
