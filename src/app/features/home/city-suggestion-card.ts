import { Component, computed, inject, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { City } from '../../core/city.model';
import { Conditions } from '../../core/current-conditions';
import { TemperatureUnitPreference } from '../../core/temperature-unit-preference';
import { conditionsView } from '../../shared/conditions-view';
import { cityPlaceWithDistrict } from '../../shared/city-label';
import { cityLink } from '../city/city-link';

/**
 * "Looks like you are in <city>": offers the weather for the city found by geolocation, with its
 * temperature once known. Opening it is the user's choice; the app never navigates by itself.
 *
 * The text puts the name on a line of its own ("Схоже, ви тут: / Київ") instead of declining it
 * ("ви в Києві"): place names cannot be declined reliably by code (Київ → Києві, Кривий Ріг →
 * Кривому Розі, Токіо stays Токіо).
 */
@Component({
  selector: 'app-city-suggestion-card',
  imports: [RouterLink, MatButtonModule, MatIconModule],
  templateUrl: './city-suggestion-card.html',
  styleUrl: './city-suggestion-card.scss',
})
export class CitySuggestionCard {
  private readonly temperatureUnit = inject(TemperatureUnitPreference).unit;

  readonly city = input.required<City>();
  /** The weather there now, once known. The card shows without it. */
  readonly conditions = input<Conditions>();
  /** The user answered «Ні». */
  readonly declined = output<void>();

  protected readonly place = computed(() => cityPlaceWithDistrict(this.city()));
  protected readonly link = computed(() => cityLink(this.city().id));
  protected readonly weather = computed(() => {
    const conditions = this.conditions();
    return conditions && conditionsView(conditions, this.temperatureUnit());
  });
}
