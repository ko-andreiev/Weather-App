import { TestBed } from '@angular/core/testing';
import { firstValueFrom, take, toArray } from 'rxjs';
import { MemoryStorage, ThrowingStorage } from './testing/memory-storage';
import {
  BROWSER_STORAGE,
  ListSchema,
  VersionedListStore,
  injectListStore,
} from './versioned-list-store';

interface Note {
  readonly id: number;
  readonly text: string;
}

const SCHEMA: ListSchema<Note> = {
  key: 'test.notes',
  version: 2,
  parseItem: (raw) => {
    const note = raw as Partial<Note> | null;
    return typeof note?.id === 'number' && typeof note.text === 'string'
      ? { id: note.id, text: note.text }
      : null;
  },
};

const A: Note = { id: 1, text: 'a' };
const B: Note = { id: 2, text: 'b' };

describe('VersionedListStore', () => {
  let storage: MemoryStorage;
  let store: VersionedListStore<Note>;

  beforeEach(() => {
    storage = new MemoryStorage();
    store = new VersionedListStore(storage, window, SCHEMA);
  });

  it('reads an empty list when nothing is stored', () => {
    expect(store.read()).toEqual([]);
    expect(store.readReport()).toEqual({ items: [], unreadable: false });
  });

  it('writes the items with the schema version under one key and reads them back in order', () => {
    expect(store.write([B, A])).toBe(true);
    expect(JSON.parse(storage.getItem('test.notes') ?? '')).toEqual({
      version: 2,
      items: [B, A],
    });
    expect(store.read()).toEqual([B, A]);
  });

  it.each([
    ['broken JSON', '{"version":2,"items":['],
    ['plain text', 'hello'],
    ['null', 'null'],
    ['a number', '42'],
    ['a bare array', JSON.stringify([A])],
    ['no version', JSON.stringify({ items: [A] })],
    ['a string version', JSON.stringify({ version: '2', items: [A] })],
    ['items not an array', JSON.stringify({ version: 2, items: { 0: A } })],
    ['an older version', JSON.stringify({ version: 1, items: [A] })],
    ['a newer version', JSON.stringify({ version: 3, items: [A] })],
  ])('reads %s as an empty list', (_case, value) => {
    storage.setItem('test.notes', value);
    expect(store.read()).toEqual([]);
    expect(store.readReport()).toEqual({ items: [], unreadable: true });
  });

  it('drops items that do not match the schema and keeps the rest', () => {
    storage.setItem(
      'test.notes',
      JSON.stringify({ version: 2, items: [A, null, { id: 'x' }, 'text', B] }),
    );
    expect(store.read()).toEqual([A, B]);
    expect(store.readReport()).toEqual({ items: [A, B], unreadable: true });
  });

  it('reports readable data as readable', () => {
    store.write([A, B]);
    expect(store.readReport()).toEqual({ items: [A, B], unreadable: false });
  });

  it('replaces unreadable data on the next write', () => {
    storage.setItem('test.notes', '{oops');
    store.write([A]);
    expect(store.read()).toEqual([A]);
  });

  it('reads an empty list and reports a failed write when storage throws', () => {
    store = new VersionedListStore(new ThrowingStorage(), window, SCHEMA);
    expect(store.read()).toEqual([]);
    expect(store.write([A])).toBe(false);
  });

  it('reads an empty list and reports a failed write without storage', () => {
    store = new VersionedListStore(null, window, SCHEMA);
    expect(store.read()).toEqual([]);
    expect(store.write([A])).toBe(false);
  });

  describe('changes from other tabs', () => {
    function storageEvent(key: string | null, newValue: string | null): void {
      window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
    }

    it('emits the new list when its key changes and ignores other keys', async () => {
      const changes = firstValueFrom(store.changes().pipe(take(2), toArray()));

      storageEvent('other.key', JSON.stringify({ version: 2, items: [A] }));
      storageEvent('test.notes', JSON.stringify({ version: 2, items: [A, B] }));
      storageEvent('test.notes', 'corrupted');

      expect(await changes).toEqual([[A, B], []]);
    });

    it('emits an empty list when the key is removed or all storage is cleared', async () => {
      const changes = firstValueFrom(store.changes().pipe(take(2), toArray()));
      storageEvent('test.notes', null);
      storageEvent(null, null);
      expect(await changes).toEqual([[], []]);
    });
  });
});

describe('injectListStore', () => {
  it('uses the injected storage', () => {
    const storage = new MemoryStorage();
    TestBed.configureTestingModule({
      providers: [{ provide: BROWSER_STORAGE, useValue: storage }],
    });
    const store = TestBed.runInInjectionContext(() => injectListStore(SCHEMA));
    store.write([A]);
    expect(storage.getItem('test.notes')).toContain('"version":2');
  });

  it('falls back to no storage when the browser refuses localStorage', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });
    expect(TestBed.inject(BROWSER_STORAGE)).toBeNull();
    vi.restoreAllMocks();
  });
});
