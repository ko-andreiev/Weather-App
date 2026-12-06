import { Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RouterLink } from '@angular/router';
import { City } from '../../core/city.model';
import { cityPlaceWithDistrict } from '../../shared/city-label';
import { cityLink } from '../city/city-link';

/**
 * "Looks like you are in <city>": offers the weather for the city found by geolocation. Opening
 * it is the user's choice; the app never navigates by itself.
 *
 * The text puts the name on a line of its own ("Схоже, ви тут: / Київ") instead of declining it
 * ("ви в Києві"): place names cannot be declined reliably by code (Київ → Києві, Кривий Ріг →
 * Кривому Розі, Токіо stays Токіо).
 */
@Component({
  selector: 'app-city-suggestion-card',
  imports: [RouterLink, MatButtonModule, MatCardModule],
  templateUrl: './city-suggestion-card.html',
  styleUrl: './city-suggestion-card.scss',
})
export class CitySuggestionCard {
  readonly city = input.required<City>();
  /** The user answered «Ні». */
  readonly declined = output<void>();

  protected readonly place = computed(() => cityPlaceWithDistrict(this.city()));
  protected readonly link = computed(() => cityLink(this.city().id));
}
