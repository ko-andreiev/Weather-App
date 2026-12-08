import { Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { LoadErrorKind } from '../../core/connectivity';

/**
 * The note above a forecast that is not fresh: «Не вдалося оновити… Показано дані на 14:30.»
 * with «Спробувати ще» when loading failed, or «Оновлюємо прогноз…» while a saved copy is shown
 * and fresh data loads. Shows nothing when the forecast is fresh.
 */
@Component({
  selector: 'app-forecast-notice',
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './forecast-notice.html',
  styleUrl: './forecast-notice.scss',
})
export class ForecastNotice {
  /** Why loading failed; the forecast shown is the last one that loaded. */
  readonly refreshError = input<LoadErrorKind>();
  /** A saved copy is shown while fresh data loads. */
  readonly updating = input(false);
  /** When the data shown is from: "14:30" or "4 грудня, 14:30". */
  readonly asOf = input.required<string>();
  /** «Спробувати ще» was pressed. */
  readonly retry = output();
}
