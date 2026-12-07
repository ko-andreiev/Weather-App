import { Service, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ListSchema, injectListStore } from './versioned-list-store';

/** Hints the user can close for good. `intro`: the «Вперше тут?» card on the home page. */
export type HintId = 'intro';

const HINT_IDS: readonly HintId[] = ['intro'];

/** Closed hints in `localStorage`: `{"version":1,"items":["intro"]}`. */
export const DISMISSED_HINTS_SCHEMA: ListSchema<HintId> = {
  key: 'weather.dismissedHints',
  version: 1,
  parseItem: (raw) => HINT_IDS.find((id) => id === raw) ?? null,
};

/**
 * Which hints the user has closed. Kept between visits; closing a hint in another tab hides it
 * here too. If storage is unavailable, a closed hint stays closed for the current visit only.
 */
@Service()
export class DismissedHints {
  private readonly store = injectListStore(DISMISSED_HINTS_SCHEMA);
  private readonly items = signal<readonly HintId[]>(this.store.read());

  constructor() {
    this.store
      .changes()
      .pipe(takeUntilDestroyed())
      .subscribe((items) => this.items.set(items));
  }

  /** Reactive when read in a template or `computed`. */
  has(id: HintId): boolean {
    return this.items().includes(id);
  }

  dismiss(id: HintId): void {
    if (!this.has(id)) {
      const items = [...this.items(), id];
      this.items.set(items);
      this.store.write(items);
    }
  }
}
