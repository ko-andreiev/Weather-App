import { Service, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TEMPERATURE_UNITS, TemperatureUnit } from '../shared/units';
import { ListSchema, injectListStore } from './versioned-list-store';

const DEFAULT_UNIT: TemperatureUnit = 'celsius';

/**
 * The chosen unit in `localStorage` as a one-item list, through the same versioned adapter as the
 * other stored data: `{"version":1,"items":["fahrenheit"]}`.
 */
export const TEMPERATURE_UNIT_SCHEMA: ListSchema<TemperatureUnit> = {
  key: 'weather.temperatureUnit',
  version: 1,
  parseItem: (raw) => TEMPERATURE_UNITS.find((unit) => unit === raw) ?? null,
};

/**
 * Which scale temperatures are shown in: °C until the user picks °F with the switch in the
 * header. Kept between visits; a change in another tab applies here too. Broken or missing data
 * reads as °C, and if storage is unavailable the choice lasts for the current visit only.
 */
@Service()
export class TemperatureUnitPreference {
  private readonly store = injectListStore(TEMPERATURE_UNIT_SCHEMA);
  private readonly items = signal<readonly TemperatureUnit[]>(this.store.read());

  /** Reactive when read in a template or `computed`. */
  readonly unit = computed<TemperatureUnit>(() => this.items()[0] ?? DEFAULT_UNIT);

  constructor() {
    this.store
      .changes()
      .pipe(takeUntilDestroyed())
      .subscribe((items) => this.items.set(items));
  }

  set(unit: TemperatureUnit): void {
    if (unit !== this.unit()) {
      this.items.set([unit]);
      this.store.write([unit]);
    }
  }
}
