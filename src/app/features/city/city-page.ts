import { Component, computed, effect, inject, input, numberAttribute } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { City } from '../../core/city.model';
import { forecastResource } from '../../core/forecast-client';
import { GeocodingClient } from '../../core/geocoding-client';
import { LoadErrorKind, loadErrorKind } from '../../core/load-error';
import { ForecastView, toForecastView } from './forecast-view';

/** What the page shows. Exactly one state at a time. */
export type CityPageState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'error'; readonly reason: LoadErrorKind }
  | { readonly kind: 'ready'; readonly city: City; readonly forecast: ForecastView };

const APP_TITLE = 'Погода';

/**
 * City page (`/city/:id`): current weather and the 7-day forecast.
 * Loads the city by its geocoding id, then its forecast; "Спробувати ще" repeats whichever of the
 * two requests failed.
 */
@Component({
  selector: 'app-city-page',
  imports: [RouterLink, MatButtonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './city-page.html',
  styleUrl: './city-page.scss',
})
export class CityPage {
  private readonly geocoding = inject(GeocodingClient);
  private readonly title = inject(Title);

  /** Open-Meteo geocoding id from the route; `NaN` when the URL segment is not a number. */
  readonly id = input.required({ transform: numberAttribute });

  /** `null` value = unknown id. */
  private readonly city = rxResource({
    params: () => this.id(),
    stream: ({ params: id }) => this.geocoding.getById(id),
  });

  /** The found city; `undefined` while loading, on error and for an unknown id. */
  protected readonly foundCity = computed(() =>
    this.city.hasValue() ? (this.city.value() ?? undefined) : undefined,
  );

  private readonly forecast = forecastResource(() => this.foundCity());

  protected readonly state = computed<CityPageState>(() => {
    const cityError = this.city.error();
    if (cityError) {
      return { kind: 'error', reason: loadErrorKind(cityError) };
    }
    if (!this.city.hasValue()) {
      return { kind: 'loading' };
    }
    const city = this.city.value();
    if (!city) {
      return { kind: 'not-found' };
    }
    const forecastError = this.forecast.error();
    if (forecastError) {
      return { kind: 'error', reason: loadErrorKind(forecastError) };
    }
    const forecast = this.forecast.hasValue() ? this.forecast.value() : undefined;
    if (!forecast) {
      return { kind: 'loading' };
    }
    return { kind: 'ready', city, forecast: toForecastView(forecast, Date.now()) };
  });

  /** "Одеська Область, Україна": tells apart cities with the same name. */
  protected readonly place = computed(() => {
    const city = this.foundCity();
    return city ? [city.admin1, city.country].filter(Boolean).join(', ') : '';
  });

  constructor() {
    effect(() => this.title.setTitle(pageTitle(this.state(), this.foundCity())));
  }

  /** Repeats the request that failed: the city lookup or the forecast. */
  protected retry(): void {
    if (this.city.error()) {
      this.city.reload();
    } else {
      this.forecast.reload();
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
