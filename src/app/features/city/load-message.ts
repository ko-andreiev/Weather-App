import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { LoadErrorKind } from '../../core/connectivity';
import { cityLink } from './city-link';

/** A city page that has nothing to show: still loading, or why it cannot. */
export type LoadMessageState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'error'; readonly reason: LoadErrorKind }
  /** The day page's date is malformed or not among the forecast days of this city. */
  | { readonly kind: 'missing-day'; readonly cityId: number };

/**
 * «Завантажуємо погоду…», «Місто не знайдено» with a link to search, «Немає з'єднання з
 * інтернетом» / «Сервіс погоди не відповідає» with «Спробувати ще», or «Цього дня немає в
 * прогнозі» with a link to the city page.
 */
@Component({
  selector: 'app-load-message',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './load-message.html',
  styleUrl: './load-message.scss',
})
export class LoadMessage {
  readonly state = input.required<LoadMessageState>();
  /** «Спробувати ще» was pressed. */
  readonly retry = output();

  protected readonly cityLink = cityLink;
}
