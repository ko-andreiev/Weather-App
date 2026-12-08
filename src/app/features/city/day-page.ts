import { Component, computed, effect, inject, input, numberAttribute } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { City } from '../../core/city.model';
import { LoadErrorKind } from '../../core/connectivity';
import { TemperatureUnitPreference } from '../../core/temperature-unit-preference';
import { cityPlaceWithDistrict } from '../../shared/city-label';
import { injectCityForecast } from './city-forecast';
import { cityLink } from './city-link';
import { DayDetailView, toDayDetailView } from './day-view';
import { ForecastNotice } from './forecast-notice';
import { toForecastView } from './forecast-view';
import { LoadMessage, LoadMessageState } from './load-message';

/** What the page shows. Exactly one state at a time. */
export type DayPageState =
  | LoadMessageState
  | {
      readonly kind: 'ready';
      readonly city: City;
      readonly day: DayDetailView;
      /** When the data is from, for «дані на …». */
      readonly asOf: string;
      /** Set when loading failed: the forecast shown is the last one that loaded. */
      readonly refreshError?: LoadErrorKind;
      /** Set while the saved copy is shown and fresh data is still loading. */
      readonly updating?: boolean;
    };

const APP_TITLE = 'Погода';

/**
 * Day page (`/city/:id/day/:date`, e.g. `/city/703448/day/2026-12-09`): one day of the city's
 * 7-day forecast with a summary and the forecast hour by hour, in the city's local time.
 * `:date` is the city-local ISO date. A malformed date, or one the city page does not list
 * (before the city's today, after the last loaded day), shows «Цього дня немає в прогнозі».
 *
 * Loads like the city page (`CityForecast`): the saved copy at once with «Оновлюємо прогноз…»,
 * the last forecast with «дані на 14:30» when loading fails, a refresh every 15 minutes.
 */
@Component({
  selector: 'app-day-page',
  imports: [RouterLink, MatButtonModule, MatIconModule, ForecastNotice, LoadMessage],
  templateUrl: './day-page.html',
  styleUrl: './day-page.scss',
  host: { class: 'sky-page', '[attr.data-sky]': 'sky()' },
})
export class DayPage {
  private readonly title = inject(Title);
  private readonly temperatureUnit = inject(TemperatureUnitPreference).unit;

  /** Open-Meteo geocoding id from the route; `NaN` when the URL segment is not a number. */
  readonly id = input.required({ transform: numberAttribute });
  /** City-local ISO date from the route, e.g. "2026-12-09"; anything else is not in the forecast. */
  readonly date = input.required<string>();

  private readonly loader = injectCityForecast(this.id);

  protected readonly state = computed<DayPageState>(() => {
    const state = this.loader.state();
    if (state.kind !== 'ready') {
      return state;
    }
    const { city, forecast, refreshError, updating } = state;
    const now = this.loader.now();
    const day = toDayDetailView(forecast, this.date(), now, this.temperatureUnit());
    if (!day) {
      return { kind: 'missing-day', cityId: city.id };
    }
    const asOf = toForecastView(forecast, now).current.asOf;
    return { kind: 'ready', city, day, asOf, refreshError, updating };
  });

  /** The city in the header: the one looked up, or the saved one when the lookup failed. */
  protected readonly shownCity = this.loader.shownCity;

  /** The sky behind the page, by the city's own time of day. */
  protected readonly sky = this.loader.sky;

  /** "Дрогобицький район, Львівська область, Україна". */
  protected readonly place = computed(() => {
    const city = this.shownCity();
    return city ? cityPlaceWithDistrict(city) : '';
  });

  protected readonly cityLink = cityLink;

  constructor() {
    effect(() => this.title.setTitle(pageTitle(this.state(), this.shownCity())));
  }

  /** "Спробувати ще": reloads, or says that there is still no internet. */
  protected retry(): void {
    this.loader.retry();
  }
}

function pageTitle(state: DayPageState, city: City | undefined): string {
  if (state.kind === 'ready') {
    return `${state.city.name}, ${state.day.dateText} — ${APP_TITLE}`;
  }
  if (city) {
    return `${city.name} — ${APP_TITLE}`;
  }
  if (state.kind === 'not-found') {
    return `Місто не знайдено — ${APP_TITLE}`;
  }
  return APP_TITLE;
}
