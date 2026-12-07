import { TestBed } from '@angular/core/testing';
import { DISMISSED_HINTS_SCHEMA, DismissedHints } from './dismissed-hints';
import { MemoryStorage, ThrowingStorage } from './testing/memory-storage';
import { BROWSER_STORAGE } from './versioned-list-store';

const KEY = DISMISSED_HINTS_SCHEMA.key;

describe('DismissedHints', () => {
  function create(storage: Storage): DismissedHints {
    TestBed.configureTestingModule({
      providers: [{ provide: BROWSER_STORAGE, useValue: storage }],
    });
    return TestBed.inject(DismissedHints);
  }

  it('starts with nothing closed', () => {
    expect(create(new MemoryStorage()).has('intro')).toBe(false);
  });

  it('remembers a closed hint in storage with a schema version', () => {
    const storage = new MemoryStorage();
    const hints = create(storage);
    hints.dismiss('intro');
    hints.dismiss('intro');

    expect(hints.has('intro')).toBe(true);
    expect(JSON.parse(storage.getItem(KEY) ?? '')).toEqual({ version: 1, items: ['intro'] });
  });

  it('reads a hint closed in an earlier visit', () => {
    const storage = new MemoryStorage();
    storage.setItem(KEY, JSON.stringify({ version: 1, items: ['intro'] }));
    expect(create(storage).has('intro')).toBe(true);
  });

  it('treats broken or unknown data as nothing closed', () => {
    const storage = new MemoryStorage();
    storage.setItem(KEY, JSON.stringify({ version: 1, items: ['other', 7] }));
    expect(create(storage).has('intro')).toBe(false);
  });

  it('still hides a closed hint for this visit when storage throws', () => {
    const hints = create(new ThrowingStorage());
    hints.dismiss('intro');
    expect(hints.has('intro')).toBe(true);
  });
});
