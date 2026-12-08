import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { LoadErrorKind } from '../../core/connectivity';

/** A city page that has nothing to show yet: still loading, or why it cannot load. */
export type LoadMessageState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'error'; readonly reason: LoadErrorKind };

/**
 * «Завантажуємо погоду…», «Місто не знайдено» with a link to search, or «Немає з'єднання з
 * інтернетом» / «Сервіс погоди не відповідає» with «Спробувати ще».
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
}
