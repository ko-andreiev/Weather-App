import { Service, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { City, parseStoredCity, storedCity } from './city.model';
import { ListSchema, injectListStore } from './versioned-list-store';

/**
 * Favorites in `localStorage`: `{"version":1,"items":[City, ...]}`. Each item keeps everything
 * the list and the city page header need, so the list renders without a network request.
 */
export const FAVORITES_SCHEMA: ListSchema<City> = {
  key: 'weather.favorites',
  version: 1,
  parseItem: parseStoredCity,
};

/**
 * The user's favorite cities, in the order they were added, without duplicates. Saved in
 * `localStorage`; changes made in another tab show up here too. If storage is unavailable, the
 * list still works for the current visit.
 */
@Service()
export class Favorites {
  private readonly store = injectListStore(FAVORITES_SCHEMA);
  private readonly stored = this.store.readReport();
  private readonly items = signal<readonly City[]>(unique(this.stored.items));
  private readonly ids = computed(() => new Set(this.items().map((city) => city.id)));
  private readonly lost = signal(this.stored.unreadable);

  /** Oldest first. */
  readonly list = this.items.asReadonly();

  /**
   * `true` when saved favorites could not be read at start (damaged or written by another
   * version of the app), so some or all of them are missing. `false` again once the list is
   * saved, which replaces the damaged data.
   */
  readonly unreadable = this.lost.asReadonly();

  constructor() {
    this.store
      .changes()
      .pipe(takeUntilDestroyed())
      .subscribe((items) => {
        this.items.set(unique(items));
        this.lost.set(false);
      });
  }

  /** Reactive when read in a template, `computed` or `effect`. */
  has(id: number): boolean {
    return this.ids().has(id);
  }

  /** Adds `city` at the end. Does nothing if it is already there. */
  add(city: City): void {
    if (!this.has(city.id)) {
      this.save([...this.items(), storedCity(city)]);
    }
  }

  /** Puts `city` back at `index` (or at the end), e.g. to undo a removal. */
  insert(city: City, index: number): void {
    if (!this.has(city.id)) {
      const items = [...this.items()];
      items.splice(index, 0, storedCity(city));
      this.save(items);
    }
  }

  remove(id: number): void {
    if (this.has(id)) {
      this.save(this.items().filter((city) => city.id !== id));
    }
  }

  /**
   * Gives the favorite with `city.id` the feature code of `city`, a fresh copy from Open-Meteo,
   * if the stored one has none (stored before the code was saved). Does nothing otherwise.
   */
  fillFeatureCode(city: City): void {
    const code = city.featureCode;
    if (!code || !this.items().some((item) => item.id === city.id && !item.featureCode)) {
      return;
    }
    this.save(
      this.items().map((item) =>
        item.id === city.id && !item.featureCode ? { ...item, featureCode: code } : item,
      ),
    );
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
    this.lost.set(false);
    this.store.write(items);
  }
}

function unique(cities: readonly City[]): City[] {
  const seen = new Set<number>();
  return cities.filter((city) => !seen.has(city.id) && seen.add(city.id));
}
