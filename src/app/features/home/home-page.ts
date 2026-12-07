import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { City } from '../../core/city.model';
import { CitySuggestion } from '../../core/city-suggestion';
import { cityConditions } from '../../core/current-conditions';
import { Favorites } from '../../core/favorites';
import { deviceHour, greeting, skyPhase } from '../../shared/sky';
import { FavoriteList } from '../favorites/favorite-list';
import { CitySearch, QUERY_PARAM } from '../search/city-search';
import { CitySuggestionCard } from './city-suggestion-card';
import { IntroCard } from './intro-card';

/**
 * Home page (`/`), drawn on the sky: a greeting, city search, the city suggested by geolocation
 * with its weather now, the favorites with theirs, and the «Вперше тут?» note for new users.
 *
 * A suggested city that is already a favorite gets no card; its tile says «Ви тут» instead.
 *
 * The suggestion card appears below the search, so it would push the search results down. To
 * keep the page from jumping under the user's finger, the card only appears while the search is
 * not in use (field not focused, nothing searched). A suggestion found while the user is
 * searching waits until they leave the field empty; once shown, the card stays until answered.
 */
@Component({
  selector: 'app-home-page',
  imports: [CitySearch, CitySuggestionCard, FavoriteList, IntroCard],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
  host: { class: 'sky-page', '[attr.data-sky]': 'sky' },
})
export class HomePage {
  private readonly suggestions = inject(CitySuggestion);
  private readonly favorites = inject(Favorites);
  private readonly route = inject(ActivatedRoute);

  protected readonly searchFocused = signal(false);
  private readonly searchQuery = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get(QUERY_PARAM) ?? '')),
    { initialValue: '' },
  );
  private readonly searching = computed(() => this.searchFocused() || this.searchQuery() !== '');

  /** The card's city: appears only while the search is idle, then stays until answered. */
  protected readonly suggestion = linkedSignal<
    { city: City | null; searching: boolean },
    City | null
  >({
    source: () => ({ city: this.suggestions.city(), searching: this.searching() }),
    computation: ({ city, searching }, previous) => {
      if (!city) {
        return null;
      }
      const alreadyShown = previous?.value?.id === city.id;
      return alreadyShown || !searching ? city : null;
    },
  });

  /**
   * The city to show in the card. A city that is already a favorite gets no card: its tile is
   * marked «Ви тут» instead (`hereId`).
   */
  protected readonly cardCity = computed(() => {
    const city = this.suggestion();
    return city && !this.favorites.has(city.id) ? city : null;
  });

  /** The suggested city's id, to mark its favorite tile; `undefined` after «Ні». */
  protected readonly hereId = computed(() => this.suggestions.city()?.id);

  private readonly hour = deviceHour();
  /** Both by the device's clock. */
  protected readonly greeting = greeting(this.hour);
  protected readonly sky = skyPhase(this.hour);

  /** Asked as soon as a city is found, so the card shows with its temperature. */
  protected readonly suggestionConditions = cityConditions(() => {
    const city = this.suggestions.city();
    return city && !this.favorites.has(city.id) ? [city] : [];
  });

  constructor() {
    this.suggestions.start();
  }

  protected decline(): void {
    this.suggestions.decline();
  }
}
