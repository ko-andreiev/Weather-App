import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { City } from '../../core/city.model';
import { Conditions, cityConditions } from '../../core/current-conditions';
import { FavoriteFeatureCodes } from '../../core/favorite-feature-codes';
import { Favorites } from '../../core/favorites';
import { TemperatureUnitPreference } from '../../core/temperature-unit-preference';
import { CityLabel, cityLabel } from '../../shared/city-label';
import { ConditionsView, conditionsView } from '../../shared/conditions-view';
import { TemperatureUnit } from '../../shared/units';
import { cityLink } from '../city/city-link';

/** How long the "Повернути" (undo) offer stays after removing a city. */
export const UNDO_DURATION_MS = 6000;

interface FavoriteRow extends CityLabel {
  readonly city: City;
  readonly link: ReturnType<typeof cityLink>;
  /** For the remove button, e.g. "Прибрати з обраних: Одеса, Техас, США". */
  readonly removeLabel: string;
  /** The weather there now; a saved copy offline; missing when neither is known. */
  readonly weather?: ConditionsView;
  /** The device is in this city. */
  readonly here: boolean;
}

/**
 * The favorites on the home page as tiles, in the order the cities were added. Built from saved
 * data, so it shows without a network; the weather now in each city arrives with one request
 * (a saved copy, marked «дані на HH:MM», when that fails). Each tile opens the city page and has
 * a remove button; a removed city can be put back from the snack bar.
 */
@Component({
  selector: 'app-favorite-list',
  imports: [RouterLink, MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './favorite-list.html',
  styleUrl: './favorite-list.scss',
})
export class FavoriteList {
  private readonly favorites = inject(Favorites);
  private readonly snackBar = inject(MatSnackBar);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly temperatureUnit = inject(TemperatureUnitPreference).unit;

  /** The city the device is in (from the geolocation suggestion); its tile says «Ви тут». */
  readonly hereId = input<number>();

  /** Saved favorites could not be read: say so instead of losing them silently. */
  protected readonly unreadable = this.favorites.unreadable;

  private readonly conditions = cityConditions(() => this.favorites.list());

  protected readonly rows = computed(() => {
    const conditions = this.conditions();
    const hereId = this.hereId();
    const unit = this.temperatureUnit();
    return this.favorites.list().map((city): FavoriteRow => {
      const label = cityLabel(city);
      const full = [label.name, label.district, label.place].filter(Boolean).join(', ');
      return {
        ...label,
        city,
        link: cityLink(city.id),
        removeLabel: `Прибрати з обраних: ${full}`,
        weather: weatherOf(conditions.get(city.id), unit),
        here: city.id === hereId,
      };
    });
  });

  constructor() {
    // Favorites stored before the feature code was saved show no district until it is known.
    inject(FavoriteFeatureCodes).fill();
  }

  protected remove(row: FavoriteRow, index: number): void {
    this.favorites.remove(row.city.id);
    afterNextRender(() => this.focusAfterRemoval(index), { injector: this.injector });
    this.snackBar
      .open(`«${row.name}» прибрано з обраних`, 'Повернути', { duration: UNDO_DURATION_MS })
      .onAction()
      .subscribe(() => this.favorites.insert(row.city, index));
  }

  /** Keeps keyboard focus in the list: the next tile, else the previous, else the empty state. */
  private focusAfterRemoval(index: number): void {
    const host = this.host.nativeElement;
    const buttons = host.querySelectorAll<HTMLElement>('button.remove');
    const target = buttons[Math.min(index, buttons.length - 1)] ?? host.querySelector('.empty');
    target?.focus();
  }
}

function weatherOf(
  conditions: Conditions | undefined,
  unit: TemperatureUnit,
): ConditionsView | undefined {
  return conditions && conditionsView(conditions, unit);
}
