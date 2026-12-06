import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { NEVER, Observable, firstValueFrom, of, throwError } from 'rxjs';
import { City } from './city.model';
import { CitySuggestion } from './city-suggestion';
import { DeviceLocation } from './device-location';
import { Coordinates } from './forecast.model';
import { GeocodingClient } from './geocoding-client';
import { ReverseGeocodingClient, ReversePlace, reversePlace } from './reverse-geocoding-client';
import {
  COUNTRYSIDE_REPLY,
  IN_KYIV,
  IN_LVIV,
  IN_ODESA,
  KYIV_REPLY,
  LVIV_REPLY,
  NEAR_BILA_TSERKVA,
  ODESA_REPLY,
  OPEN_METEO_BY_ID,
} from './reverse-geocoding.fixtures';

// Real Open-Meteo results for «Київ».
const KYIV_CAPITAL = OPEN_METEO_BY_ID[703448];
const KYIV_MYKOLAIV: City = {
  id: 704213,
  name: 'Київ',
  admin1: 'Миколаївська область',
  admin2: 'Вознесенський район',
  country: 'Україна',
  latitude: 47.86401,
  longitude: 31.02245,
  timezone: 'Europe/Kyiv',
  featureCode: 'PPL',
};
const KYIV_US: City = {
  id: 5689962,
  name: 'Київ',
  admin1: 'Північна Дакота',
  country: 'США',
  latitude: 47.8575,
  longitude: -100.51153,
  timezone: 'America/Chicago',
  featureCode: 'PPL',
};
const KYIV_RESULTS = [KYIV_CAPITAL, KYIV_MYKOLAIV, KYIV_US];
const NEAR_KYIV_MYKOLAIV: Coordinates = { latitude: 47.86, longitude: 31.02 };

describe('CitySuggestion', () => {
  let located: Observable<Coordinates | null>;
  let reply: () => Observable<ReversePlace>;
  let search: (name: string) => Observable<City[]>;
  let getById: (id: number) => Observable<City | null>;
  let reverseCalls: Coordinates[];
  let searchCalls: string[];
  let getCalls: number[];

  beforeEach(() => {
    located = of(IN_KYIV);
    reply = () => of(reversePlace(KYIV_REPLY));
    search = (name) => of(name === 'Київ' ? KYIV_RESULTS : []);
    getById = (id) => of(OPEN_METEO_BY_ID[id] ?? null);
    reverseCalls = [];
    searchCalls = [];
    getCalls = [];
    TestBed.configureTestingModule({
      providers: [
        { provide: DeviceLocation, useValue: { locate: () => located } },
        {
          provide: ReverseGeocodingClient,
          useValue: {
            place: (at: Coordinates) => {
              reverseCalls.push(at);
              return reply();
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
            getById: (id: number) => {
              getCalls.push(id);
              return getById(id);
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

  it('suggests Lviv in central Lviv, where BigDataCloud names only the raion and a district (#34)', async () => {
    located = of(IN_LVIV);
    reply = () => of(reversePlace(LVIV_REPLY));

    const city = await firstValueFrom(suggestion().lookup());

    expect(city?.id).toBe(702550);
    expect(city?.name).toBe('Львів');
    // The city district (ADM4) is skipped, the city is next; no name search needed.
    expect(getCalls).toEqual([703236, 702550]);
    expect(searchCalls).toEqual([]);
  });

  it('suggests Odesa in central Odesa, where the city is only in the informative list', async () => {
    located = of(IN_ODESA);
    reply = () => of(reversePlace(ODESA_REPLY));

    expect((await firstValueFrom(suggestion().lookup()))?.name).toBe('Одеса');
    expect(getCalls).toEqual([701965, 698740]);
  });

  it('skips a settlement farther than the radius', async () => {
    located = of(IN_LVIV);
    reply = () => of({ geonameIds: [698740], names: [] });

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
  });

  it('falls back to the names when no id is a settlement, and still suggests nothing in the countryside', async () => {
    located = of(NEAR_BILA_TSERKVA);
    reply = () => of(reversePlace(COUNTRYSIDE_REPLY));

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
    // Hromada (ADM3), raion (unknown to Open-Meteo), region (ADM1).
    expect(getCalls).toEqual([13543316, 712541, 703446]);
    expect(searchCalls).toEqual(['Білоцерківський район', 'Білоцерківська міська громада']);
  });

  it('finds the city by name when BigDataCloud gives no ids', async () => {
    located = of(NEAR_KYIV_MYKOLAIV);
    reply = () => of({ geonameIds: [], names: ['Київ'] });

    expect(await firstValueFrom(suggestion().lookup())).toBe(KYIV_MYKOLAIV);
  });

  it('does not suggest a district found by name', async () => {
    located = of(IN_ODESA);
    reply = () => of({ geonameIds: [], names: ['Приморський район'] });
    search = () => of([OPEN_METEO_BY_ID[701965]]);

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
  });

  it('suggests nothing and sends nothing when location is denied or unavailable', async () => {
    located = of(null);

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
    expect(reverseCalls).toEqual([]);
    expect(searchCalls).toEqual([]);
  });

  it('suggests nothing when BigDataCloud fails', async () => {
    reply = () => throwError(() => new HttpErrorResponse({ status: 0 }));

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
    expect(searchCalls).toEqual([]);
    expect(getCalls).toEqual([]);
  });

  it('suggests nothing when Open-Meteo fails', async () => {
    getById = () => throwError(() => new HttpErrorResponse({ status: 503 }));
    search = () => throwError(() => new HttpErrorResponse({ status: 503 }));

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
  });

  it('suggests nothing when no place name matches a city nearby', async () => {
    reply = () => of({ geonameIds: [], names: ['Атлантичний океан'] });

    expect(await firstValueFrom(suggestion().lookup())).toBeNull();
  });

  it('gives up when the lookup hangs', async () => {
    vi.useFakeTimers();
    try {
      reply = () => NEVER;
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
