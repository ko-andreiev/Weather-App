import { Service, inject } from '@angular/core';
import { Observable, concatMap, first, from, map } from 'rxjs';
import { City } from './city.model';
import { Coordinates } from './forecast.model';
import { GeocodingClient } from './geocoding-client';

/**
 * A city found by name counts as the place at some coordinates only if it is this close. Large
 * enough for the outskirts of a big city (Kyiv, Tokyo), small enough to skip a namesake far away.
 */
export const MAX_PLACE_DISTANCE_KM = 40;

/**
 * How many same-named places to ask Open-Meteo for. Common village names have dozens of
 * namesakes ("Петрівка": 34 in Open-Meteo), and the right one must be among them.
 */
export const RESOLVE_SEARCH_COUNT = 100;

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance (haversine). */
export function distanceKm(a: Coordinates, b: Coordinates): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The city closest to `at`, or `null` if none is within `maxKm`. */
export function nearestCity(
  cities: readonly City[],
  at: Coordinates,
  maxKm = MAX_PLACE_DISTANCE_KM,
): City | null {
  let nearest: City | null = null;
  let nearestKm = maxKm;
  for (const city of cities) {
    const km = distanceKm(city, at);
    if (km <= nearestKm) {
      nearest = city;
      nearestKm = km;
    }
  }
  return nearest;
}

/**
 * Looks up each key (a name, an id) in turn and emits the nearest match to `at` for the first
 * key that has one, or `null` if none does. Later keys are not looked up once a match is found.
 * Lookup errors are passed through.
 */
export function findCity<K>(
  keys: readonly K[],
  at: Coordinates,
  lookup: (key: K) => Observable<readonly City[]>,
): Observable<City | null> {
  return from(keys).pipe(
    concatMap((key) => lookup(key).pipe(map((cities) => nearestCity(cities, at)))),
    first((city): city is City => city !== null, null),
  );
}

/**
 * Turns a place known by name or GeoNames id and coordinates (from another geocoder:
 * BigDataCloud, Photon) into an Open-Meteo city, which the city page and favorites need. The rule:
 * the nearest Open-Meteo city with that name or id within `MAX_PLACE_DISTANCE_KM`.
 */
@Service()
export class PlaceResolver {
  private readonly geocoding = inject(GeocodingClient);

  /**
   * The nearest Open-Meteo city named like the first of `names` that has one near `at`, or
   * `null`. Only cities that pass `accept` count. Sends one Open-Meteo search per name tried.
   * Errors are passed through.
   */
  resolve(
    names: readonly string[],
    at: Coordinates,
    accept: (city: City) => boolean = () => true,
  ): Observable<City | null> {
    return findCity(names, at, (name) =>
      this.geocoding
        .search(name, RESOLVE_SEARCH_COUNT)
        .pipe(map((cities) => cities.filter(accept))),
    );
  }

  /**
   * The first Open-Meteo city among `ids` (GeoNames ids, which Open-Meteo uses too) that passes
   * `accept` and lies within `MAX_PLACE_DISTANCE_KM` of `at`, or `null`. Sends one Open-Meteo
   * lookup per id tried; an unknown id is skipped. Other errors are passed through.
   */
  resolveIds(
    ids: readonly number[],
    at: Coordinates,
    accept: (city: City) => boolean = () => true,
  ): Observable<City | null> {
    return findCity(ids, at, (id) =>
      this.geocoding.getById(id).pipe(map((city) => (city && accept(city) ? [city] : []))),
    );
  }
}
