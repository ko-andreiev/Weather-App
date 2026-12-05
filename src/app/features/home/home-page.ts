import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { City } from '../../core/city.model';
import { CitySuggestion } from '../../core/city-suggestion';
import { FavoriteList } from '../favorites/favorite-list';
import { CitySearch, QUERY_PARAM } from '../search/city-search';
import { CitySuggestionCard } from './city-suggestion-card';

/**
 * Home page (`/`): the city suggested by geolocation, city search and the favorites list.
 *
 * The suggestion card sits above the search, so showing it moves the search field down. To keep
 * the field from jumping under the user's finger, the card only appears while the search is not
 * in use (field not focused, nothing searched). A suggestion found while the user is searching
 * waits until they leave the field empty; once shown, the card stays until answered.
 */
@Component({
  selector: 'app-home-page',
  imports: [CitySearch, CitySuggestionCard, FavoriteList],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
})
export class HomePage {
  private readonly suggestions = inject(CitySuggestion);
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

  constructor() {
    this.suggestions.start();
  }

  protected decline(): void {
    this.suggestions.decline();
  }
}
