import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Observable, firstValueFrom, of, throwError } from 'rxjs';
import { City } from './city.model';
import { Coordinates } from './forecast.model';
import { GeocodingClient } from './geocoding-client';
import {
  PlaceResolver,
  RESOLVE_SEARCH_COUNT,
  distanceKm,
  findCity,
  nearestCity,
} from './place-resolver';
import { IN_LVIV, OPEN_METEO_BY_ID } from './reverse-geocoding.fixtures';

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

describe('PlaceResolver', () => {
  it('searches Open-Meteo by name and picks the nearest match', async () => {
    const calls: [string, number | undefined][] = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: GeocodingClient,
          useValue: {
            search: (name: string, count?: number) => {
              calls.push([name, count]);
              return of(KYIV_RESULTS);
            },
          },
        },
      ],
    });

    const city = await firstValueFrom(
      TestBed.inject(PlaceResolver).resolve(['Київ'], NEAR_KYIV_MYKOLAIV),
    );

    expect(city).toBe(KYIV_MYKOLAIV);
    expect(calls).toEqual([['Київ', RESOLVE_SEARCH_COUNT]]);
  });

  it('looks up GeoNames ids in Open-Meteo and takes the first accepted place nearby', async () => {
    const calls: number[] = [];
    TestBed.configureTestingModule({
      providers: [
        {
          provide: GeocodingClient,
          useValue: {
            getById: (id: number) => {
              calls.push(id);
              return of(OPEN_METEO_BY_ID[id] ?? null);
            },
          },
        },
      ],
    });
    const resolver = TestBed.inject(PlaceResolver);
    const isCity = (city: City) => city.featureCode === 'PPLA';

    // 1: unknown to Open-Meteo; 703236: a district, not accepted.
    expect(
      (await firstValueFrom(resolver.resolveIds([1, 703236, 702550, 702549], IN_LVIV, isCity)))
        ?.name,
    ).toBe('Львів');
    expect(calls).toEqual([1, 703236, 702550]);
    // Odesa is accepted but far from Lviv.
    expect(await firstValueFrom(resolver.resolveIds([698740], IN_LVIV, isCity))).toBeNull();
    expect(await firstValueFrom(resolver.resolveIds([], IN_LVIV))).toBeNull();
  });
});
