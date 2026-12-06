import { TestBed } from '@angular/core/testing';
import { City } from './city.model';
import { FAVORITES_SCHEMA, Favorites } from './favorites';
import { MemoryStorage, ThrowingStorage } from './testing/memory-storage';
import { BROWSER_STORAGE } from './versioned-list-store';

const KEY = FAVORITES_SCHEMA.key;

const ODESA_UA: City = {
  id: 698740,
  name: 'Одеса',
  admin1: 'Одеська Область',
  country: 'Україна',
  countryCode: 'UA',
  latitude: 46.48572,
  longitude: 30.74383,
  timezone: 'Europe/Kyiv',
};
const ODESA_US: City = {
  id: 5527554,
  name: 'Одеса',
  admin1: 'Техас',
  country: 'США',
  countryCode: 'US',
  latitude: 31.84568,
  longitude: -102.36764,
  timezone: 'America/Chicago',
};
const TOKYO: City = {
  id: 1850147,
  name: 'Токіо',
  admin1: 'Токіо',
  country: 'Японія',
  latitude: 35.6895,
  longitude: 139.69171,
  timezone: 'Asia/Tokyo',
};

describe('Favorites', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = new MemoryStorage();
  });

  function create(): Favorites {
    TestBed.configureTestingModule({
      providers: [{ provide: BROWSER_STORAGE, useValue: storage }],
    });
    return TestBed.inject(Favorites);
  }

  function stored(): unknown {
    return JSON.parse(storage.getItem(KEY) ?? 'null');
  }

  function ids(favorites: Favorites): number[] {
    return favorites.list().map((city) => city.id);
  }

  it('starts empty', () => {
    expect(create().list()).toEqual([]);
  });

  it('keeps cities in the order they were added and saves them', () => {
    const favorites = create();
    favorites.add(TOKYO);
    favorites.add(ODESA_US);
    favorites.add(ODESA_UA);

    expect(ids(favorites)).toEqual([TOKYO.id, ODESA_US.id, ODESA_UA.id]);
    expect(stored()).toEqual({ version: 1, items: [TOKYO, ODESA_US, ODESA_UA] });
  });

  it('restores the saved list, in order, on the next visit', () => {
    create().add(ODESA_US);
    TestBed.inject(Favorites).add(TOKYO);
    TestBed.resetTestingModule();

    const favorites = create();
    expect(favorites.list()).toEqual([ODESA_US, TOKYO]);
  });

  it('does not add a city twice', () => {
    const favorites = create();
    favorites.add(TOKYO);
    favorites.add({ ...TOKYO, name: 'Tokyo' });
    expect(favorites.list()).toEqual([TOKYO]);
  });

  it('stores only City fields, the feature code too (it decides whether the district is shown)', () => {
    const favorites = create();
    favorites.add({ ...TOKYO, featureCode: 'PPLC', population: 9_000_000 } as City);
    expect(stored()).toEqual({ version: 1, items: [{ ...TOKYO, featureCode: 'PPLC' }] });
  });

  it('fills in a missing feature code and keeps the rest of the stored city', () => {
    const favorites = create();
    [TOKYO, ODESA_UA].forEach((city) => favorites.add(city));
    favorites.fillFeatureCode({ ...ODESA_UA, name: 'Odesa', featureCode: 'PPLA' });
    expect(stored()).toEqual({
      version: 1,
      items: [TOKYO, { ...ODESA_UA, featureCode: 'PPLA' }],
    });
  });

  it('does not change a stored feature code, nor add a city that is not a favorite', () => {
    const favorites = create();
    favorites.add({ ...TOKYO, featureCode: 'PPLC' });
    favorites.fillFeatureCode({ ...TOKYO, featureCode: 'PPL' });
    favorites.fillFeatureCode({ ...ODESA_UA, featureCode: 'PPLA' });
    expect(favorites.list()).toEqual([{ ...TOKYO, featureCode: 'PPLC' }]);
  });

  it('removes a city and keeps the order of the rest', () => {
    const favorites = create();
    [TOKYO, ODESA_US, ODESA_UA].forEach((city) => favorites.add(city));
    favorites.remove(ODESA_US.id);
    expect(ids(favorites)).toEqual([TOKYO.id, ODESA_UA.id]);
    expect(stored()).toEqual({ version: 1, items: [TOKYO, ODESA_UA] });
  });

  it('puts a removed city back where it was', () => {
    const favorites = create();
    [TOKYO, ODESA_US, ODESA_UA].forEach((city) => favorites.add(city));
    favorites.remove(ODESA_US.id);
    favorites.insert(ODESA_US, 1);
    expect(ids(favorites)).toEqual([TOKYO.id, ODESA_US.id, ODESA_UA.id]);
  });

  it('answers has() reactively and toggles', () => {
    const favorites = create();
    expect(favorites.has(TOKYO.id)).toBe(false);
    favorites.toggle(TOKYO);
    expect(favorites.has(TOKYO.id)).toBe(true);
    favorites.toggle(TOKYO);
    expect(favorites.has(TOKYO.id)).toBe(false);
    expect(favorites.list()).toEqual([]);
  });

  it('starts empty from corrupted storage, says so, then saves over it', () => {
    storage.setItem(KEY, '{"version":1,"items":[{"id":');
    const favorites = create();
    expect(favorites.list()).toEqual([]);
    expect(favorites.unreadable()).toBe(true);
    favorites.add(TOKYO);
    expect(stored()).toEqual({ version: 1, items: [TOKYO] });
    expect(favorites.unreadable()).toBe(false);
  });

  it('does not report readable or missing favorites as unreadable', () => {
    expect(create().unreadable()).toBe(false);
    TestBed.resetTestingModule();
    storage.setItem(KEY, JSON.stringify({ version: 1, items: [TOKYO] }));
    expect(create().unreadable()).toBe(false);
  });

  it('starts empty from an unknown schema version', () => {
    storage.setItem(KEY, JSON.stringify({ version: 99, items: [TOKYO] }));
    expect(create().list()).toEqual([]);
  });

  it('drops duplicates found in storage', () => {
    storage.setItem(KEY, JSON.stringify({ version: 1, items: [TOKYO, ODESA_UA, TOKYO] }));
    expect(ids(create())).toEqual([TOKYO.id, ODESA_UA.id]);
  });

  it('keeps working in memory when storage throws', () => {
    storage = new ThrowingStorage();
    const favorites = create();
    expect(favorites.list()).toEqual([]);
    favorites.add(TOKYO);
    expect(favorites.has(TOKYO.id)).toBe(true);
  });

  it('picks up changes made in another tab', () => {
    const favorites = create();
    favorites.add(TOKYO);

    const otherTab = JSON.stringify({ version: 1, items: [TOKYO, ODESA_UA] });
    storage.setItem(KEY, otherTab);
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: otherTab }));
    expect(ids(favorites)).toEqual([TOKYO.id, ODESA_UA.id]);
    expect(favorites.has(ODESA_UA.id)).toBe(true);

    window.dispatchEvent(new StorageEvent('storage', { key: null, newValue: null }));
    expect(favorites.list()).toEqual([]);
  });
});
