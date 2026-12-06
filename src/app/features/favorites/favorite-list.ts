import { Component, ElementRef, Injector, afterNextRender, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { City } from '../../core/city.model';
import { FavoriteFeatureCodes } from '../../core/favorite-feature-codes';
import { Favorites } from '../../core/favorites';
import { CityLabel, cityLabel } from '../../shared/city-label';
import { cityLink } from '../city/city-link';

/** How long the "Повернути" (undo) offer stays after removing a city. */
export const UNDO_DURATION_MS = 6000;

interface FavoriteRow extends CityLabel {
  readonly city: City;
  readonly link: ReturnType<typeof cityLink>;
  /** For the remove button, e.g. "Прибрати з обраних: Одеса, Техас, США". */
  readonly removeLabel: string;
}

/**
 * The favorites list on the home page, in the order the cities were added. Built only from
 * saved data, so it shows without a network. Each row opens the city page and has a remove
 * button; a removed city can be put back from the snack bar.
 */
@Component({
  selector: 'app-favorite-list',
  imports: [
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatIconModule,
    MatListModule,
    MatTooltipModule,
  ],
  templateUrl: './favorite-list.html',
  styleUrl: './favorite-list.scss',
})
export class FavoriteList {
  private readonly favorites = inject(Favorites);
  private readonly snackBar = inject(MatSnackBar);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** Saved favorites could not be read: say so instead of losing them silently. */
  protected readonly unreadable = this.favorites.unreadable;

  protected readonly rows = computed(() => {
    return this.favorites.list().map((city): FavoriteRow => {
      const label = cityLabel(city);
      const full = [label.name, label.district, label.place].filter(Boolean).join(', ');
      return {
        ...label,
        city,
        link: cityLink(city.id),
        removeLabel: `Прибрати з обраних: ${full}`,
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

  /** Keeps keyboard focus in the list: the next row, else the previous, else the empty state. */
  private focusAfterRemoval(index: number): void {
    const host = this.host.nativeElement;
    const buttons = host.querySelectorAll<HTMLElement>('button.remove');
    const target = buttons[Math.min(index, buttons.length - 1)] ?? host.querySelector('.empty');
    target?.focus();
  }
}
