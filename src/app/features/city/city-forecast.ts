import { LiveAnnouncer } from '@angular/cdk/a11y';
import { DOCUMENT, Signal, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, fromEvent, interval, merge, tap } from 'rxjs';
import { City } from '../../core/city.model';
import { Connectivity, LoadErrorKind } from '../../core/connectivity';
import { Favorites } from '../../core/favorites';
import { forecastResource } from '../../core/forecast-client';
import { Forecast } from '../../core/forecast.model';
import { GeocodingClient } from '../../core/geocoding-client';
import { SavedForecasts } from '../../core/saved-forecasts';
import { SkyPhase, deviceHour, skyPhase } from '../../shared/sky';
import { daysBetween, zonedNow } from '../../shared/time';

/** What a city's forecast page can show. Exactly one state at a time. */
export type CityForecastState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'error'; readonly reason: LoadErrorKind }
  | {
      readonly kind: 'ready';
      readonly city: City;
      readonly forecast: Forecast;
      /**
       * Set when loading failed: the forecast shown is the last one that loaded, kept in memory
       * or saved in storage on an earlier visit.
       */
      readonly refreshError?: LoadErrorKind;
      /**
       * Set while the forecast shown is the copy saved on an earlier visit and fresh data is
       * still loading (or the failure is still being explained).
       */
      readonly updating?: boolean;
    };

/** How often the clock ticks: day labels and the refresh check follow it. */
export const CLOCK_TICK_MS = 60_000;
/** Open-Meteo updates current conditions every 15 minutes. */
export const REFRESH_AFTER_MS = 15 * 60_000;

/**
 * Loads a city by its geocoding id, then its forecast, for the city page and the day page.
 * Create it in a component field initializer: `injectCityForecast(() => this.id())`.
 *
 * Keeps itself fresh without a page reload: `now` follows the clock, the forecast reloads every
 * 15 minutes while the tab is visible (and on return to the tab), and a failed request is
 * retried when the browser comes back online. If a refresh fails, the last forecast stays with
 * `refreshError` set.
 *
 * Works offline too: every forecast that loads is saved with its city (`SavedForecasts`). When
 * the page opens, the saved copy is ready right away with `updating` set and is replaced as
 * soon as fresh data loads. If loading fails, it stays with `refreshError` set.
 *
 * While the browser reports no network (`Connectivity.online`), the forecast is not requested at
 * all: the saved or last forecast is ready with `refreshError: 'offline'` right away, and fresh
 * data loads when the browser is back online. A request sent offline could only fail after a
 * wait, or be answered from a cache as if it were fresh.
 */
export class CityForecast {
  private readonly geocoding = inject(GeocodingClient);
  private readonly connectivity = inject(Connectivity);
  private readonly document = inject(DOCUMENT);
  private readonly favorites = inject(Favorites);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly savedForecasts = inject(SavedForecasts);

  /** Epoch ms, updated every minute and when the tab becomes visible. */
  private readonly clock = signal(Date.now());
  readonly now = this.clock.asReadonly();
  /** When the forecast was last requested (load, retry or refresh). */
  private lastRequestAt = Date.now();

  /** `null` value = unknown id. */
  private readonly city = rxResource({
    params: () => this.id(),
    stream: ({ params: id }) =>
      this.geocoding.getById(id).pipe(
        // A favorite stored before the feature code was saved gets it from this fresh copy.
        tap((city) => city && this.favorites.fillFeatureCode(city)),
      ),
  });

  /** The found city; `undefined` while loading, on error and for an unknown id. */
  readonly foundCity = computed(() =>
    this.city.hasValue() ? (this.city.value() ?? undefined) : undefined,
  );

  /** No request while the browser is offline; going back online sends it. */
  private readonly forecast = forecastResource(() =>
    this.connectivity.online() ? this.foundCity() : undefined,
  );

  /**
   * The last forecast that loaded for the current city. Unlike `forecast.value()`, it survives
   * a failed refresh; it is dropped when the city changes.
   */
  private readonly lastForecast = linkedSignal<
    { city: City | undefined; forecast: Forecast | undefined },
    Forecast | undefined
  >({
    source: () => ({
      city: this.foundCity(),
      forecast: this.forecast.hasValue() ? this.forecast.value() : undefined,
    }),
    computation: (source, previous) =>
      source.forecast ??
      (previous && previous.source.city === source.city ? previous.value : undefined),
  });

  /**
   * The error of the request that failed (city lookup or forecast), if any. A resource keeps its
   * error while it reloads, so a retry that is running counts as no failure: the page shows it
   * is loading instead of the old error.
   */
  private readonly failure = computed(
    () =>
      (this.city.isLoading() ? undefined : this.city.error()) ??
      (this.forecast.isLoading() ? undefined : this.forecast.error()),
  );

  /** The forecast saved for this city on an earlier visit, if it still has days to show. */
  private readonly saved = computed(() => {
    const saved = this.savedForecasts.get(this.id());
    if (!saved) {
      return undefined;
    }
    const today = zonedNow(saved.forecast.timezone, this.now());
    return saved.forecast.daily.some((day) => daysBetween(today, day.date) >= 0)
      ? saved
      : undefined;
  });

  /** No internet, or the weather service? May take a request to this app's own server. */
  private readonly failureKind = rxResource({
    params: () => this.failure(),
    stream: ({ params: error }) => this.connectivity.classify(error),
  });

  /**
   * Why fresh data is missing: `offline` whenever the browser is offline, else the reason of the
   * failed request. `undefined` while there is no failure, or while it is being classified.
   */
  private readonly failureReason = computed<LoadErrorKind | undefined>(() => {
    if (!this.connectivity.online()) {
      return 'offline';
    }
    if (!this.failure()) {
      return undefined;
    }
    if (this.failureKind.error()) {
      return 'unavailable';
    }
    return this.failureKind.hasValue() ? this.failureKind.value() : undefined;
  });

  readonly state = computed<CityForecastState>(() => {
    const city = this.foundCity();
    const forecast = this.lastForecast();
    const reason = this.failureReason();
    if (city && forecast) {
      return { kind: 'ready', city, forecast, refreshError: reason };
    }
    if (this.city.hasValue() && !this.city.value()) {
      return { kind: 'not-found' };
    }
    // No fresh forecast yet: show the saved one while loading, and keep it if loading fails.
    const saved = this.saved();
    if (saved) {
      return {
        kind: 'ready',
        city: city ?? saved.city,
        forecast: saved.forecast,
        refreshError: reason,
        updating: !reason,
      };
    }
    return reason ? { kind: 'error', reason } : { kind: 'loading' };
  });

  /** The city in the header: the one looked up, or the saved one when the lookup failed. */
  readonly shownCity = computed(() => {
    const state = this.state();
    return state.kind === 'ready' ? state.city : this.foundCity();
  });

  /** The sky behind the page: by the city's own time of day, by the device's until it is known. */
  readonly sky = computed<SkyPhase>(() => {
    const timeZone = this.shownCity()?.timezone;
    return skyPhase(timeZone ? zonedNow(timeZone, this.now()).hour : deviceHour(this.now()));
  });

  constructor(private readonly id: Signal<number>) {
    // Keep every forecast that loads for the offline fallback (writes storage, not signals).
    effect(() => {
      const city = this.foundCity();
      if (city && this.forecast.hasValue()) {
        this.savedForecasts.save(city, this.forecast.value());
      }
    });

    const win = this.document.defaultView;
    merge(interval(CLOCK_TICK_MS), fromEvent(this.document, 'visibilitychange'))
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.clock.set(Date.now());
        this.refreshIfDue();
      });
    // `Connectivity` hears the event first, so the forecast request is already allowed here.
    (win ? fromEvent(win, 'online') : EMPTY).pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.failure()) {
        this.reload();
      }
    });
  }

  /** "Спробувати ще": reloads, or says that there is still no internet. */
  retry(): void {
    if (this.connectivity.recheck()) {
      this.reload();
    } else {
      void this.announcer.announce("Досі немає з'єднання з інтернетом");
    }
  }

  /** Repeats the request that failed (the city lookup or the forecast), else reloads the forecast. */
  private reload(): void {
    this.lastRequestAt = Date.now();
    if (this.city.error()) {
      this.city.reload();
    } else {
      this.forecast.reload();
    }
  }

  /** Reloads when the data is 15+ minutes old, the tab is visible, online and nothing is loading. */
  private refreshIfDue(): void {
    if (
      this.connectivity.online() &&
      this.document.visibilityState === 'visible' &&
      Date.now() - this.lastRequestAt >= REFRESH_AFTER_MS &&
      !this.city.isLoading() &&
      !this.forecast.isLoading()
    ) {
      this.reload();
    }
  }
}

/** A `CityForecast` for the city id `id` reads. Call in an injection context. */
export function injectCityForecast(id: Signal<number>): CityForecast {
  return new CityForecast(id);
}
