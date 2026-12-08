import { TestBed } from '@angular/core/testing';
import { TEMPERATURE_UNIT_SCHEMA, TemperatureUnitPreference } from './temperature-unit-preference';
import { MemoryStorage, ThrowingStorage } from './testing/memory-storage';
import { BROWSER_STORAGE } from './versioned-list-store';

const KEY = TEMPERATURE_UNIT_SCHEMA.key;

describe('TemperatureUnitPreference', () => {
  function create(storage: Storage): TemperatureUnitPreference {
    TestBed.configureTestingModule({
      providers: [{ provide: BROWSER_STORAGE, useValue: storage }],
    });
    return TestBed.inject(TemperatureUnitPreference);
  }

  it('starts in °C', () => {
    expect(create(new MemoryStorage()).unit()).toBe('celsius');
  });

  it('remembers the chosen unit in storage with a schema version', () => {
    const storage = new MemoryStorage();
    const preference = create(storage);
    preference.set('fahrenheit');

    expect(preference.unit()).toBe('fahrenheit');
    expect(JSON.parse(storage.getItem(KEY) ?? '')).toEqual({ version: 1, items: ['fahrenheit'] });

    preference.set('celsius');
    expect(preference.unit()).toBe('celsius');
    expect(JSON.parse(storage.getItem(KEY) ?? '')).toEqual({ version: 1, items: ['celsius'] });
  });

  it('writes nothing when the unit stays the same', () => {
    const storage = new MemoryStorage();
    create(storage).set('celsius');
    expect(storage.getItem(KEY)).toBeNull();
  });

  it('reads the unit chosen in an earlier visit', () => {
    const storage = new MemoryStorage();
    storage.setItem(KEY, JSON.stringify({ version: 1, items: ['fahrenheit'] }));
    expect(create(storage).unit()).toBe('fahrenheit');
  });

  it.each([
    ['an unknown unit', JSON.stringify({ version: 1, items: ['kelvin'] })],
    ['another version', JSON.stringify({ version: 2, items: ['fahrenheit'] })],
    ['broken JSON', '{"version":1,'],
  ])('reads %s as °C', (_, stored) => {
    const storage = new MemoryStorage();
    storage.setItem(KEY, stored);
    expect(create(storage).unit()).toBe('celsius');
  });

  it('keeps the choice for this visit when storage throws', () => {
    const preference = create(new ThrowingStorage());
    expect(preference.unit()).toBe('celsius');
    preference.set('fahrenheit');
    expect(preference.unit()).toBe('fahrenheit');
  });

  it('picks up a change made in another tab', () => {
    const preference = create(new MemoryStorage());
    const otherTab = JSON.stringify({ version: 1, items: ['fahrenheit'] });
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: otherTab }));
    expect(preference.unit()).toBe('fahrenheit');

    // The other tab cleared all storage.
    window.dispatchEvent(new StorageEvent('storage', { key: null, newValue: null }));
    expect(preference.unit()).toBe('celsius');
  });
});
