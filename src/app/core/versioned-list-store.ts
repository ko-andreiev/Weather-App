import { DOCUMENT, InjectionToken, inject } from '@angular/core';
import { EMPTY, Observable, filter, fromEvent, map } from 'rxjs';

/**
 * The browser's `localStorage`, or `null` when the browser refuses it (some privacy modes throw
 * a `SecurityError` on access). Tests provide their own `Storage`.
 */
export const BROWSER_STORAGE = new InjectionToken<Storage | null>('BROWSER_STORAGE', {
  providedIn: 'root',
  factory: () => {
    try {
      return inject(DOCUMENT).defaultView?.localStorage ?? null;
    } catch {
      return null;
    }
  },
});

/** How one list is kept in storage. */
export interface ListSchema<T> {
  /** Storage key, e.g. `weather.favorites`. One key per list. */
  readonly key: string;
  /**
   * Version of the stored shape. Bump it when the item shape changes in a way `parseItem` can no
   * longer read: data with any other version is ignored and replaced on the next write.
   */
  readonly version: number;
  /** Checks one stored item and returns it typed, or `null` to drop it. */
  readonly parseItem: (raw: unknown) => T | null;
}

/** A list read from storage. */
export interface StoredRead<T> {
  readonly items: T[];
  /**
   * Something was stored but could not be read, wholly or partly: broken JSON, a wrong shape, an
   * unknown version or items that `parseItem` rejected. Those items are lost.
   */
  readonly unreadable: boolean;
}

/** What is written under the key: `{"version":1,"items":[...]}`. */
interface StoredList {
  readonly version: number;
  readonly items: readonly unknown[];
}

/**
 * A list of items kept as JSON under one `localStorage` key, with a schema version.
 *
 * Storage is never trusted: missing or broken JSON, a wrong shape, an unknown version or a
 * storage that throws (private mode, quota, disabled) all read as an empty list, and items that
 * `parseItem` rejects are dropped. Writes that fail return `false` instead of throwing, so the
 * app keeps working with the list in memory.
 *
 * Create one per list with `injectListStore(schema)`.
 */
export class VersionedListStore<T> {
  constructor(
    private readonly storage: Storage | null,
    private readonly window: Window | null,
    readonly schema: ListSchema<T>,
  ) {}

  read(): T[] {
    return this.readReport().items;
  }

  /** Like `read()`, and says whether stored data had to be dropped. */
  readReport(): StoredRead<T> {
    return this.parse(this.readRaw());
  }

  /** Returns `false` when storage is unavailable or full. */
  write(items: readonly T[]): boolean {
    if (!this.storage) {
      return false;
    }
    const stored: StoredList = { version: this.schema.version, items };
    try {
      this.storage.setItem(this.schema.key, JSON.stringify(stored));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * The list as changed by another tab of this app (the `storage` event never fires in the tab
   * that wrote). Also emits when that tab cleared all storage.
   */
  changes(): Observable<T[]> {
    if (!this.window) {
      return EMPTY;
    }
    return fromEvent<StorageEvent>(this.window, 'storage').pipe(
      filter((event) => event.key === this.schema.key || event.key === null),
      map((event) => this.parse(event.key === null ? null : event.newValue).items),
    );
  }

  private readRaw(): string | null {
    try {
      return this.storage?.getItem(this.schema.key) ?? null;
    } catch {
      return null;
    }
  }

  private parse(json: string | null): StoredRead<T> {
    const unreadable: StoredRead<T> = { items: [], unreadable: true };
    if (json === null) {
      return { items: [], unreadable: false };
    }
    let stored: unknown;
    try {
      stored = JSON.parse(json);
    } catch {
      return unreadable;
    }
    if (!isStoredList(stored) || stored.version !== this.schema.version) {
      return unreadable;
    }
    const items = stored.items
      .map(this.schema.parseItem)
      .filter((item): item is T => item !== null);
    return { items, unreadable: items.length < stored.items.length };
  }
}

/** Creates a store for `schema` over the browser's `localStorage`. Call in an injection context. */
export function injectListStore<T>(schema: ListSchema<T>): VersionedListStore<T> {
  return new VersionedListStore(
    inject(BROWSER_STORAGE),
    inject(DOCUMENT).defaultView ?? null,
    schema,
  );
}

function isStoredList(value: unknown): value is StoredList {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Partial<StoredList>).version === 'number' &&
    Array.isArray((value as Partial<StoredList>).items)
  );
}
