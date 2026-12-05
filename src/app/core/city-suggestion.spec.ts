import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { NEVER, Observable, firstValueFrom, of, throwError } from 'rxjs';
import { City } from './city.model';
import { CitySuggestion, distanceKm, findCity, nearestCity } from './city-suggestion';
import { DeviceLocation } from './device-location';
import { Coordinates } from './forecast.model';
import { GeocodingClient } from './geocoding-client';
import { ReverseGeocodingClient } from './reverse-geocoding-client';

// Real Open-Meteo results for «Київ».
const KYIV_CAPITAL: City = {
  id: 703448,
  name: 'Київ',
  admin1: 'Місто Київ',
  country: 'Україна',
  latitude: 50.45466,
  longitude: 30.5238,
  timezone: 'Europe/Kyiv',
};
const KYIV_MYKOLAIV: City = {
  id: 704213,
  name: 'Київ',
  admin1: 'Миколаївська область',
  admin2: 'Вознесенський район',
  country: 'Україна',
  latitude: 47.86401,
  longitude: 31.02245,
  timezone: 'Europe/Kyiv',
};
const KYIV_US: City = {
  id: 5689962,
  name: 'Київ',
  admin1: 'Північна Дакота',
  country: 'США',
  latitude: 47.8575,
  longitude: -100.51153,
  timezone: 'America/Chicago',
};
const KYIV_RESULTS = [KYIV_CAPITAL, KYIV_MYKOLAIV, KYIV_US];

const BILA_TSERKVA: City = {
  id: 712165,
  name: 'Біла Церква',
  admin1: 'Київська область',
  country: 'Україна',
  latitude: 49.80939,
  longitude: 30.11209,
  timezone: 'Europe/Kyiv',
};
// A raion with this name exists in Donetsk oblast, far from Bila Tserkva.
const VOZNESENSKYI_DONETSK: City = {
  id: 697302,
  name: 'Вознесенський район',
  admin1: 'Донецька Область',
  country: 'Україна',
  latitude: 47.93161,
  longitude: 37.62971,
  timezone: 'Europe/Kyiv',
};

const IN_KYIV: Coordinates = { latitude: 50.45, longitude: 30.52 };
const NEAR_KYIV_MYKOLAIV: Coordinates = { latitude: 47.86, longitude: 31.02 };
const IN_BILA_TSERKVA: Coordinates = { latitude: 49.8, longitude: 30.05 };

describe('distanceKm', () => {
  it('measures great-circle distance', () => {
    const lviv = { latitude: 49.83826, longitude: 24.02324 };
    expect(distanceKm(KYIV_CAPITAL, lviv)).toBeCloseTo(469, -1);
    expect(distanceKm(IN_KYIV, IN_KYIV)).toBe(0);
  });
});

describe('nearestCity', () => {
  it('picks the capital for coordinates in Kyiv', () => {
    expect(nearestCity(KYIV_RESULTS, IN_KYIV)).toBe(KYIV_CAPITAL);
  });

  it('picks the village Kyiv in Mykolaiv oblast for coordinates there, not the capital', () => {
    expect(nearestCity(KYIV_RESULTS, NEAR_KYIV_MYKOLAIV)).toBe(KYIV_MYKOLAIV);
  });

  it('returns null when every match is farther than the radius', () => {
    expect(nearestCity([VOZNESENSKYI_DONETSK], IN_BILA_TSERKVA)).toBeNull();
    expect(nearestCity(KYIV_RESULTS, { latitude: 35.69, longitude: 139.69 })).toBeNull();
    expect(nearestCity([], IN_KYIV)).toBeNull();
  });

  it('accepts a match right at the radius and rejects one just past it', () => {
    const km = distanceKm(KYIV_CAPITAL, IN_BILA_TSERKVA);
    expect(nearestCity([KYIV_CAPITAL], IN_BILA_TSERKVA, km)).toBe(KYIV_CAPITAL);
    expect(nearestCity([KYIV_CAPITAL], IN_BILA_TSERKVA, km - 0.1)).toBeNull();
  });
});

describe('findCity', () => {
  function searchFrom(results: Record<string, City[]>) {
    const searched: string[] = [];
    const search = (name: string): Observable<City[]> => {
      searched.push(name);
      return of(results[name] ?? []);
    };
    return { search, searched };
  }

  it('uses the first name with a match nearby and stops searching', async () => {
    const { search, searched } = searchFrom({ Київ: KYIV_RESULTS });

    const city = await firstValueFrom(findCity(['Київ', 'Шевченківський район'], IN_KYIV, search));

    expect(city).toBe(KYIV_CAPITAL);
    expect(searched).toEqual(['Київ']);
  });

  it('falls back to the locality when the city name has no match nearby', async () => {
    const { search, searched } = searchFrom({
      'Білоцерківський район': [],
      'Біла Церква': [BILA_TSERKVA],
    });

    const city = await firstValueFrom(
      findCity(['Білоцерківський район', 'Біла Церква'], IN_BILA_TSERKVA, search),
    );

    expect(city).toBe(BILA_TSERKVA);
    expect(searched).toEqual(['Білоцерківський район', 'Біла Церква']);
  });

  it('skips a same-named place far away', async () => {
    const { search } = searchFrom({ 'Вознесенський район': [VOZNESENSKYI_DONETSK] });

    const city = await firstValueFrom(
      findCity(['Вознесенський район', 'Прибузька сільська громада'], NEAR_KYIV_MYKOLAIV, search),
    );

    expect(city).toBeNull();
  });

  it('emits null for no names', async () => {
    const { search, searched } = searchFrom({});

    expect(await firstValueFrom(findCity([], IN_KYIV, search))).toBeNull();
    expect(searched).toEqual([]);
  });

  it('passes search errors through', async () => {
    const error = new HttpErrorResponse({ status: 502 });

    await expect(
      firstValueFrom(findCity(['Київ'], IN_KYIV, () => throwError(() => error))),
    ).rejects.toBe(error);
  });
});

describe('CitySuggestion', () => {
  let located: Observable<Coordinates | null>;
  let names: () => Observable<string[]>;
  let search: (name: string) => Observable<City[]>;
  let reverseCalls: Coordinates[];
  let searchCalls: string[];

  beforeEach(() => {
    located = of(IN_KYIV);
    names = () => of(['Київ', 'Шевченківський район']);
    search = (name) => of(name === 'Київ' ? KYIV_RESULTS : []);
    reverseCalls = [];
    searchCalls = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: DeviceLocation, useValue: { locate: () => located } },
        {
          provide: ReverseGeocodingClient,
          useValue: {
            placeNames: (at: Coordinates) => {
              reverseCalls.push(at);
              return names();
            },
          },
        },
        {
          provide: GeocodingClient,
          useValue: {
            search: (name: string) => {
              searchCalls.push(name);
              return search(name);
            },
          },
        },
      ],
    });
  });

  function suggestion(): CitySuggestion {
    return TestBed.inject(CitySuggestion);
  }

  it('suggests the city at the device location', async () => {
    expect(await firstValueFrom(suggestion().lookup())).toBe(KYIV_CAPITAL);
    expect(reverseCalls).toEqual([IN_KYIV]);
  });

  it('suggests nothing and sends nothing when location is denied or unavailable', async () => {
    located = of(null);

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
    expect(reverseCalls).toEqual([]);
    expect(searchCalls).toEqual([]);
  });

  it('suggests nothing when BigDataCloud fails', async () => {
    names = () => throwError(() => new HttpErrorResponse({ status: 0 }));

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
    expect(searchCalls).toEqual([]);
  });

  it('suggests nothing when Open-Meteo fails', async () => {
    search = () => throwError(() => new HttpErrorResponse({ status: 503 }));

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
  });

  it('suggests nothing when no place name matches a city nearby', async () => {
    names = () => of(['Атлантичний океан']);

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
  });

  it('gives up when the lookup hangs', async () => {
    vi.useFakeTimers();
    try {
      names = () => NEVER;
      const result = firstValueFrom(suggestion().lookup());

      await vi.advanceTimersByTimeAsync(15_000);

      expect(await result).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('exposes the city after start() and looks up only once per visit', () => {
    const service = suggestion();
    expect(service.city()).toBeNull();

    service.start();
    service.start();

    expect(service.city()).toBe(KYIV_CAPITAL);
    expect(reverseCalls).toHaveLength(1);
  });

  it('hides the city for the rest of the visit once declined', () => {
    const service = suggestion();
    service.start();

    service.decline();
    service.start();

    expect(service.city()).toBeNull();
    expect(reverseCalls).toHaveLength(1);
  });
});
