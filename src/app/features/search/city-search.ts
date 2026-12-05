import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { City } from '../../core/city.model';
import { Connectivity } from '../../core/connectivity';
import { GeocodingClient } from '../../core/geocoding-client';
import { cityLink } from '../city/city-link';
import { IDLE, MIN_QUERY_LENGTH, SearchState, citySearchStates } from './city-search-state';

/** One row of the results list. */
interface CityOption {
  readonly id: number;
  readonly name: string;
  /** "Кіровоградська область, Україна": tells same-named cities apart. */
  readonly details: string;
  readonly link: ReturnType<typeof cityLink>;
}

/**
 * City search by name (Ukrainian or English). Shows matching cities with region and country;
 * picking one opens its city page. Explains what is going on in every state and offers a retry
 * when the search fails.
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
  private readonly queries = new Subject<string>();
  private readonly retries = new Subject<void>();

  /** The text in the field, as typed. */
  protected readonly text = signal('');

  protected readonly state = toSignal(
    citySearchStates(this.queries, this.retries, (query) => this.geocoding.search(query), {
      classify: (error) => this.connectivity.classify(error),
    }),
    { initialValue: IDLE },
  );

  protected readonly options = computed(() => {
    const state = this.state();
    return state.status === 'results' ? state.cities.map(toOption) : [];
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

  /** Enter (the "search" key on a phone keyboard) hides the keyboard so the results are visible. */
  protected onSubmit(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    input.blur();
  }
}

function toOption(city: City): CityOption {
  return {
    id: city.id,
    name: city.name,
    details: [city.admin1, city.country].filter(Boolean).join(', '),
    link: cityLink(city.id),
  };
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
