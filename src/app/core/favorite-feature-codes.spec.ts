import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { City, GeocodingApiLocation } from './city.model';
import { FavoriteFeatureCodes } from './favorite-feature-codes';
import { Favorites } from './favorites';
import { GEOCODING_API_URL } from './geocoding-client';
import { MemoryStorage } from './testing/memory-storage';
import { BROWSER_STORAGE } from './versioned-list-store';

const HRUSHIV: City = {
  id: 708008,
  name: 'Грушів',
  admin1: 'Львівська Область',
  admin2: 'Drohobytskyi Raion',
  country: 'Україна',
  countryCode: 'UA',
  latitude: 49.39,
  longitude: 23.6,
  timezone: 'Europe/Kyiv',
};
const LVIV: City = { ...HRUSHIV, id: 702550, name: 'Львів', admin2: 'Lvivskyi Raion' };
const TOKYO: City = {
  id: 1850147,
  name: 'Токіо',
  latitude: 35.6895,
  longitude: 139.69171,
  timezone: 'Asia/Tokyo',
  featureCode: 'PPLC',
};

function location(city: City, featureCode: string): GeocodingApiLocation {
  return {
    id: city.id,
    name: city.name,
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: city.timezone,
    feature_code: featureCode,
  };
}

describe('FavoriteFeatureCodes', () => {
  let favorites: Favorites;
  let codes: FavoriteFeatureCodes;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BROWSER_STORAGE, useValue: new MemoryStorage() },
      ],
    });
    favorites = TestBed.inject(Favorites);
    codes = TestBed.inject(FavoriteFeatureCodes);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function lookups() {
    return http.match((r) => r.url === `${GEOCODING_API_URL}/get`);
  }

  it('asks about each favorite without a code, one at a time, and stores the codes', () => {
    [HRUSHIV, TOKYO, LVIV].forEach((city) => favorites.add(city));
    codes.fill();

    let pending = lookups();
    expect(pending.map((r) => r.request.params.get('id'))).toEqual([String(HRUSHIV.id)]);
    pending[0].flush(location(HRUSHIV, 'PPL'));
    pending = lookups();
    expect(pending.map((r) => r.request.params.get('id'))).toEqual([String(LVIV.id)]);
    pending[0].flush(location(LVIV, 'PPLA'));

    expect(favorites.list()).toEqual([
      { ...HRUSHIV, featureCode: 'PPL' },
      TOKYO,
      { ...LVIV, featureCode: 'PPLA' },
    ]);
    expect(lookups()).toEqual([]);
  });

  it('keeps everything else of the stored favorite', () => {
    favorites.add(HRUSHIV);
    codes.fill();
    lookups()[0].flush({ ...location(HRUSHIV, 'PPL'), name: 'Hrushiv', admin2: 'Інший район' });
    expect(favorites.list()).toEqual([{ ...HRUSHIV, featureCode: 'PPL' }]);
  });

  it('sends nothing while offline', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BROWSER_STORAGE, useValue: new MemoryStorage() },
      ],
    });
    TestBed.inject(Favorites).add(HRUSHIV);
    TestBed.inject(FavoriteFeatureCodes).fill();
    expect(
      TestBed.inject(HttpTestingController).match((r) => r.url === `${GEOCODING_API_URL}/get`),
    ).toEqual([]);
  });

  it('keeps the favorite as it was when a lookup fails, and asks again on the next fill', () => {
    favorites.add(HRUSHIV);
    favorites.add(LVIV);
    codes.fill();
    lookups()[0].error(new ProgressEvent('error'));
    lookups()[0].flush(location(LVIV, 'PPLA'));
    expect(favorites.list()).toEqual([HRUSHIV, { ...LVIV, featureCode: 'PPLA' }]);

    codes.fill();
    const again = lookups();
    expect(again.map((r) => r.request.params.get('id'))).toEqual([String(HRUSHIV.id)]);
    again[0].flush(location(HRUSHIV, 'PPL'));
    expect(favorites.list()[0]).toEqual({ ...HRUSHIV, featureCode: 'PPL' });
  });

  it('does not ask again in this visit about an id Open-Meteo does not know', () => {
    favorites.add(HRUSHIV);
    codes.fill();
    lookups()[0].flush('Not found', { status: 400, statusText: 'Bad Request' });
    expect(favorites.list()).toEqual([HRUSHIV]);
    codes.fill();
    expect(lookups()).toEqual([]);
  });

  it('does not start a second run while one is going', () => {
    favorites.add(HRUSHIV);
    codes.fill();
    codes.fill();
    expect(lookups()).toHaveLength(1);
  });

  it('does not bring back a favorite removed while its lookup ran', () => {
    favorites.add(HRUSHIV);
    codes.fill();
    favorites.remove(HRUSHIV.id);
    lookups()[0].flush(location(HRUSHIV, 'PPL'));
    expect(favorites.list()).toEqual([]);
  });
});
