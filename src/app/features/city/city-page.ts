import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  Component,
  DOCUMENT,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  numberAttribute,
  signal,
} from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { EMPTY, fromEvent, interval, merge, tap } from 'rxjs';
import { City } from '../../core/city.model';
import { Connectivity, LoadErrorKind } from '../../core/connectivity';
import { Favorites } from '../../core/favorites';
import { forecastResource } from '../../core/forecast-client';
import { Forecast } from '../../core/forecast.model';
import { GeocodingClient } from '../../core/geocoding-client';
import { SavedForecasts } from '../../core/saved-forecasts';
import { TemperatureUnitPreference } from '../../core/temperature-unit-preference';
import { cityPlaceWithDistrict } from '../../shared/city-label';
import { deviceHour, skyPhase } from '../../shared/sky';
import { zonedNow } from '../../shared/time';
import { ForecastView, toForecastView } from './forecast-view';

/** What the page shows. Exactly one state at a time. */
export type CityPageState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'error'; readonly reason: LoadErrorKind }
  | {
      readonly kind: 'ready';
      readonly city: City;
      readonly forecast: ForecastView;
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

const APP_TITLE = 'Погода';

/** How often the clock ticks: day labels and the refresh check follow it. */
export const CLOCK_TICK_MS = 60_000;
/** Open-Meteo updates current conditions every 15 minutes. */
export const REFRESH_AFTER_MS = 15 * 60_000;

/**
 * City page (`/city/:id`): current weather and the 7-day forecast.
 * Loads the city by its geocoding id, then its forecast; "Спробувати ще" repeats whichever of the
 * two requests failed.
 *
 * Keeps itself fresh without a page reload: "Сьогодні"/"Завтра" follow the city's clock, the
 * forecast reloads every 15 minutes while the tab is visible (and on return to the tab), and
 * a failed request is retried when the browser comes back online. If a refresh fails, the last
 * forecast stays on screen with a note saying it could not be updated.
 *
 * Works offline too: every forecast that loads is saved with its city (`SavedForecasts`). When
 * the page opens, the saved copy is shown right away with "Оновлюємо прогноз…" and replaced as
 * soon as fresh data loads. If loading fails, it stays with the same note as a failed refresh,
 * "дані на 14:30" in the city's time.
 *
 * While the browser reports no network (`Connectivity.online`), the forecast is not requested at
 * all: the page shows the saved or last forecast with the "no internet" note right away, and
 * loads fresh data when the browser is back online. A request sent offline could only fail
 * after a wait, or be answered from a cache as if it were fresh.
 */
@Component({
  selector: 'app-city-page',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule, MatTooltipModule],
  templateUrl: './city-page.html',
  styleUrl: './city-page.scss',
  host: { class: 'sky-page', '[attr.data-sky]': 'sky()' },
})
export class CityPage {
  private readonly geocoding = inject(GeocodingClient);
  private readonly connectivity = inject(Connectivity);
  private readonly title = inject(Title);
  private readonly document = inject(DOCUMENT);
  private readonly favorites = inject(Favorites);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly savedForecasts = inject(SavedForecasts);
  private readonly temperatureUnit = inject(TemperatureUnitPreference).unit;

  /** Open-Meteo geocoding id from the route; `NaN` when the URL segment is not a number. */
  readonly id = input.required({ transform: numberAttribute });

  /** Epoch ms, updated every minute and when the tab becomes visible. */
  private readonly now = signal(Date.now());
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
  protected readonly foundCity = computed(() =>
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

  /**
   * The forecast saved for this city on an earlier visit, with its view, if it still has days to
   * show. Storage is read once per city.
   */
  private readonly saved = computed(() => {
    const saved = this.savedForecasts.get(this.id());
    const forecast = saved && toForecastView(saved.forecast, this.now(), this.temperatureUnit());
    return saved && forecast && forecast.days.length > 0
      ? { city: saved.city, forecast }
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

  protected readonly state = computed<CityPageState>(() => {
    const city = this.foundCity();
    const forecast = this.lastForecast();
    const reason = this.failureReason();
    if (city && forecast) {
      return {
        kind: 'ready',
        city,
        forecast: toForecastView(forecast, this.now(), this.temperatureUnit()),
        refreshError: reason,
      };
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
  protected readonly shownCity = computed(() => {
    const state = this.state();
    return state.kind === 'ready' ? state.city : this.foundCity();
  });

  /** "Дрогобицький район, Львівська область, Україна": tells apart cities with the same name. */
  protected readonly place = computed(() => {
    const city = this.shownCity();
    return city ? cityPlaceWithDistrict(city) : '';
  });

  /** The sky behind the page: by the city's own time of day, by the device's until it is known. */
  protected readonly sky = computed(() => {
    const timeZone = this.shownCity()?.timezone;
    return skyPhase(timeZone ? zonedNow(timeZone, this.now()).hour : deviceHour(this.now()));
  });

  /** Whether the shown city is a favorite; drives the star in the header. */
  protected readonly isFavorite = computed(() => {
    const city = this.shownCity();
    return city ? this.favorites.has(city.id) : false;
  });

  constructor() {
    effect(() => this.title.setTitle(pageTitle(this.state(), this.shownCity())));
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
        this.now.set(Date.now());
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
  protected retry(): void {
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

  /** The star: adds the city to favorites or removes it, and tells screen readers. */
  protected toggleFavorite(city: City): void {
    this.favorites.toggle(city);
    void this.announcer.announce(
      this.favorites.has(city.id) ? 'Додано в обрані' : 'Прибрано з обраних',
    );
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

function pageTitle(state: CityPageState, city: City | undefined): string {
  if (city) {
    return `${city.name} — ${APP_TITLE}`;
  }
  if (state.kind === 'not-found') {
    return `Місто не знайдено — ${APP_TITLE}`;
  }
  return APP_TITLE;
}
