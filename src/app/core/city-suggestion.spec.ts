import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { NEVER, Observable, firstValueFrom, of, throwError } from 'rxjs';
import { City } from './city.model';
import { CitySuggestion } from './city-suggestion';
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

const IN_KYIV: Coordinates = { latitude: 50.45, longitude: 30.52 };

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
