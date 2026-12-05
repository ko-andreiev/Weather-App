import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject, tap } from 'rxjs';
import { City } from '../../core/city.model';
import { Connectivity } from '../../core/connectivity';
import { GeocodingClient } from '../../core/geocoding-client';
import { cityLink } from '../city/city-link';
import { IDLE, MIN_QUERY_LENGTH, SearchState, citySearchStates } from './city-search-state';

/** URL query parameter that keeps the search text, e.g. `/?q=Київ`. */
export const QUERY_PARAM = 'q';

/** Same as the input's `maxlength`. */
const MAX_QUERY_LENGTH = 100;

/** One row of the results list. */
interface CityOption {
  readonly id: number;
  readonly name: string;
  /**
   * District, e.g. "Баштанський район". Only set when another result has the same name, region
   * and country. Shown on its own line so it is never cut off on a phone.
   */
  readonly district?: string;
  /** "Кіровоградська область, Україна": tells same-named cities apart. */
  readonly details: string;
  readonly link: ReturnType<typeof cityLink>;
}

/**
 * City search by name (Ukrainian or English). Shows matching cities with region and country;
 * picking one opens its city page. Explains what is going on in every state and offers a retry
 * when the search fails.
 *
 * The searched text is kept in the URL (`?q=`), replacing the history entry, so going back from
 * a city page (or reloading) shows the same results again.
 */
@Component({
  selector: 'app-city-search',
  imports: [
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatListModule,
    MatProgressBarModule,
  ],
  templateUrl: './city-search.html',
  styleUrl: './city-search.scss',
})
export class CitySearch {
  private readonly geocoding = inject(GeocodingClient);
  private readonly connectivity = inject(Connectivity);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly queries = new Subject<string>();
  private readonly retries = new Subject<void>();

  private readonly restoredQuery = (this.queryInUrl() ?? '').slice(0, MAX_QUERY_LENGTH);

  /** The text in the field, as typed. */
  protected readonly text = signal(this.restoredQuery);

  protected readonly state = toSignal(
    citySearchStates(this.queries, this.retries, (query) => this.geocoding.search(query), {
      initialQuery: this.restoredQuery,
      classify: (error) => this.connectivity.classify(error),
    }).pipe(tap((state) => this.keepQueryInUrl(state))),
    { initialValue: IDLE },
  );

  protected readonly options = computed(() => {
    const state = this.state();
    return state.status === 'results' ? toOptions(state.cities) : [];
  });

  /** The message under the field. Read out by screen readers when it changes. */
  protected readonly message = computed(() => describe(this.state()));

  protected readonly failed = computed(() => this.state().status === 'error');

  protected onInput(text: string): void {
    this.text.set(text);
    this.queries.next(text);
  }

  protected clear(input: HTMLInputElement): void {
    this.onInput('');
    input.focus();
  }

  protected retry(): void {
    this.retries.next();
  }

  private queryInUrl(): string | null {
    return this.route.snapshot.queryParamMap.get(QUERY_PARAM);
  }

  private keepQueryInUrl(state: SearchState): void {
    const query = state.status === 'idle' ? null : state.query;
    if (query === this.queryInUrl()) {
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { [QUERY_PARAM]: query },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  /** Enter (the "search" key on a phone keyboard) hides the keyboard so the results are visible. */
  protected onSubmit(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    input.blur();
  }
}

function toOptions(cities: readonly City[]): CityOption[] {
  const place = (city: City) => [city.admin1, city.country].filter(Boolean).join(', ');
  const counts = new Map<string, number>();
  for (const city of cities) {
    const key = `${city.name}|${place(city)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return cities.map((city) => {
    const ambiguous = (counts.get(`${city.name}|${place(city)}`) ?? 0) > 1;
    return {
      id: city.id,
      name: city.name,
      district: ambiguous ? city.admin2 : undefined,
      details: place(city),
      link: cityLink(city.id),
    };
  });
}

function describe(state: SearchState): string {
  switch (state.status) {
    case 'idle':
      return `Введіть назву міста українською або англійською (щонайменше ${MIN_QUERY_LENGTH} літери).`;
    case 'loading':
      return `Шукаємо «${state.query}»…`;
    case 'results':
      return `Знайдено: ${state.cities.length}. Оберіть своє місто.`;
    case 'empty':
      return `За запитом «${state.query}» нічого не знайдено. Перевірте назву або спробуйте англійською.`;
    case 'error':
      return state.failure === 'offline'
        ? "Немає з'єднання з інтернетом. Перевірте мережу і спробуйте ще."
        : 'Сервіс погоди не відповідає. Спробуйте ще раз трохи згодом.';
  }
}
