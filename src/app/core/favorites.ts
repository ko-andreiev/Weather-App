import { Service, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { City } from './city.model';
import { ListSchema, injectListStore } from './versioned-list-store';

/**
 * Favorites in `localStorage`: `{"version":1,"items":[City, ...]}`. Each item keeps everything
 * the list and the city page header need, so the list renders without a network request.
 */
export const FAVORITES_SCHEMA: ListSchema<City> = {
  key: 'weather.favorites',
  version: 1,
  parseItem: parseFavorite,
};

/**
 * The user's favorite cities, in the order they were added, without duplicates. Saved in
 * `localStorage`; changes made in another tab show up here too. If storage is unavailable, the
 * list still works for the current visit.
 */
@Service()
export class Favorites {
  private readonly store = injectListStore(FAVORITES_SCHEMA);
  private readonly items = signal<readonly City[]>(unique(this.store.read()));
  private readonly ids = computed(() => new Set(this.items().map((city) => city.id)));

  /** Oldest first. */
  readonly list = this.items.asReadonly();

  constructor() {
    this.store
      .changes()
      .pipe(takeUntilDestroyed())
      .subscribe((items) => this.items.set(unique(items)));
  }

  /** Reactive when read in a template, `computed` or `effect`. */
  has(id: number): boolean {
    return this.ids().has(id);
  }

  /** Adds `city` at the end. Does nothing if it is already there. */
  add(city: City): void {
    if (!this.has(city.id)) {
      this.save([...this.items(), toFavorite(city)]);
    }
  }

  /** Puts `city` back at `index` (or at the end), e.g. to undo a removal. */
  insert(city: City, index: number): void {
    if (!this.has(city.id)) {
      const items = [...this.items()];
      items.splice(index, 0, toFavorite(city));
      this.save(items);
    }
  }

  remove(id: number): void {
    if (this.has(id)) {
      this.save(this.items().filter((city) => city.id !== id));
    }
  }

  toggle(city: City): void {
    if (this.has(city.id)) {
      this.remove(city.id);
    } else {
      this.add(city);
    }
  }

  private save(items: readonly City[]): void {
    this.items.set(items);
    this.store.write(items);
  }
}

/** Only the known `City` fields, so nothing extra ends up in storage. */
function toFavorite(city: City): City {
  return {
    id: city.id,
    name: city.name,
    admin1: city.admin1,
    admin2: city.admin2,
    country: city.country,
    countryCode: city.countryCode,
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: city.timezone,
  };
}

function unique(cities: readonly City[]): City[] {
  const seen = new Set<number>();
  return cities.filter((city) => !seen.has(city.id) && seen.add(city.id));
}

/** A stored favorite, checked field by field. `null` if it cannot be shown or opened. */
export function parseFavorite(raw: unknown): City | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const item = raw as Record<string, unknown>;
  const { id, name, latitude, longitude, timezone } = item;
  if (
    typeof id !== 'number' ||
    !Number.isInteger(id) ||
    id <= 0 ||
    typeof name !== 'string' ||
    !name ||
    typeof latitude !== 'number' ||
    !Number.isFinite(latitude) ||
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    typeof timezone !== 'string' ||
    !timezone
  ) {
    return null;
  }
  return {
    id,
    name,
    admin1: optionalText(item['admin1']),
    admin2: optionalText(item['admin2']),
    country: optionalText(item['country']),
    countryCode: optionalText(item['countryCode']),
    latitude,
    longitude,
    timezone,
  };
}

function optionalText(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}
