import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, computed, effect, inject, input, numberAttribute } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { City } from '../../core/city.model';
import { LoadErrorKind } from '../../core/connectivity';
import { Favorites } from '../../core/favorites';
import { TemperatureUnitPreference } from '../../core/temperature-unit-preference';
import { cityPlaceWithDistrict } from '../../shared/city-label';
import { injectCityForecast } from './city-forecast';
import { dayLink } from './city-link';
import { ForecastNotice } from './forecast-notice';
import { ForecastView, toForecastView } from './forecast-view';
import { LoadMessage } from './load-message';

/** What the page shows. Exactly one state at a time. */
export type CityPageState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'error'; readonly reason: LoadErrorKind }
  | {
      readonly kind: 'ready';
      readonly city: City;
      readonly forecast: ForecastView;
      /** Set when loading failed: the forecast shown is the last one that loaded. */
      readonly refreshError?: LoadErrorKind;
      /** Set while the saved copy is shown and fresh data is still loading. */
      readonly updating?: boolean;
    };

const APP_TITLE = 'Погода';

/**
 * City page (`/city/:id`): current weather and the 7-day forecast; each day links to its day
 * page (`/city/:id/day/:date`). Loading, refreshing and the offline fallback live in `CityForecast`: the page opens
 * with the saved copy and «Оновлюємо прогноз…», keeps the last forecast with «дані на 14:30»
 * when loading fails, and "Спробувати ще" repeats whichever request failed.
 */
@Component({
  selector: 'app-city-page',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    ForecastNotice,
    LoadMessage,
  ],
  templateUrl: './city-page.html',
  styleUrl: './city-page.scss',
  host: { class: 'sky-page', '[attr.data-sky]': 'sky()' },
})
export class CityPage {
  private readonly title = inject(Title);
  private readonly favorites = inject(Favorites);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly temperatureUnit = inject(TemperatureUnitPreference).unit;

  /** Open-Meteo geocoding id from the route; `NaN` when the URL segment is not a number. */
  readonly id = input.required({ transform: numberAttribute });

  private readonly loader = injectCityForecast(this.id);

  protected readonly state = computed<CityPageState>(() => {
    const state = this.loader.state();
    return state.kind === 'ready'
      ? {
          ...state,
          forecast: toForecastView(state.forecast, this.loader.now(), this.temperatureUnit()),
        }
      : state;
  });

  /** The city in the header: the one looked up, or the saved one when the lookup failed. */
  protected readonly shownCity = this.loader.shownCity;

  /** The sky behind the page, by the city's own time of day. */
  protected readonly sky = this.loader.sky;

  /** "Дрогобицький район, Львівська область, Україна": tells apart cities with the same name. */
  protected readonly place = computed(() => {
    const city = this.shownCity();
    return city ? cityPlaceWithDistrict(city) : '';
  });

  protected readonly dayLink = dayLink;

  /** Whether the shown city is a favorite; drives the star in the header. */
  protected readonly isFavorite = computed(() => {
    const city = this.shownCity();
    return city ? this.favorites.has(city.id) : false;
  });

  constructor() {
    effect(() => this.title.setTitle(pageTitle(this.state(), this.shownCity())));
  }

  /** "Спробувати ще": reloads, or says that there is still no internet. */
  protected retry(): void {
    this.loader.retry();
  }

  /** The star: adds the city to favorites or removes it, and tells screen readers. */
  protected toggleFavorite(city: City): void {
    this.favorites.toggle(city);
    void this.announcer.announce(
      this.favorites.has(city.id) ? 'Додано в обрані' : 'Прибрано з обраних',
    );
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
