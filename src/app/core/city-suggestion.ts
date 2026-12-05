import { Service, computed, inject, signal } from '@angular/core';
import { Observable, catchError, concatMap, first, from, map, of, switchMap, timeout } from 'rxjs';
import { City } from './city.model';
import { DeviceLocation } from './device-location';
import { Coordinates } from './forecast.model';
import { GeocodingClient } from './geocoding-client';
import { ReverseGeocodingClient } from './reverse-geocoding-client';

/**
 * A city found by name is suggested only if it is this close to the device. Large enough for
 * the outskirts of a big city (Kyiv, Tokyo), small enough to skip a namesake far away.
 */
export const MAX_SUGGESTION_DISTANCE_KM = 40;

/** Gives up on the place lookup (BigDataCloud and Open-Meteo together) after this long. */
export const SUGGESTION_LOOKUP_TIMEOUT_MS = 15_000;

/**
 * How many same-named places to ask Open-Meteo for. Common village names have dozens of
 * namesakes ("Петрівка": 34 in Open-Meteo), and the right one must be among them.
 */
const SEARCH_COUNT = 100;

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
  maxKm = MAX_SUGGESTION_DISTANCE_KM,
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
 * Searches each name in turn and emits the nearest match to `at` for the first name that has
 * one, or `null` if none does. Later names are not searched once a match is found. Search
 * errors are passed through.
 */
export function findCity(
  names: readonly string[],
  at: Coordinates,
  search: (name: string) => Observable<City[]>,
): Observable<City | null> {
  return from(names).pipe(
    concatMap((name) => search(name).pipe(map((cities) => nearestCity(cities, at)))),
    first((city): city is City => city !== null, null),
  );
}

/**
 * Suggests the city the device is in: device location (rounded to about 1 km) → place names
 * from BigDataCloud → the nearest Open-Meteo city with that name. Runs once per visit.
 *
 * Every failure ends in "no suggestion": no Geolocation API, denied permission, timeout, no
 * place name, no Open-Meteo city nearby, BigDataCloud or Open-Meteo down. The suggestion is a
 * shortcut, the search works without it, so a failure is not worth an error message.
 */
@Service()
export class CitySuggestion {
  private readonly location = inject(DeviceLocation);
  private readonly reverseGeocoding = inject(ReverseGeocodingClient);
  private readonly geocoding = inject(GeocodingClient);

  private readonly found = signal<City | null>(null);
  private readonly declined = signal(false);
  private started = false;

  /** The suggested city; `null` while looking, when nothing was found and once declined. */
  readonly city = computed(() => (this.declined() ? null : this.found()));

  /** Starts the lookup. Only the first call in a visit does anything. */
  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;
    this.lookup().subscribe((city) => this.found.set(city));
  }

  /** "Not my city": hides the suggestion for the rest of the visit. */
  decline(): void {
    this.declined.set(true);
  }

  /** Emits the city at the device's location or `null`, then completes. Never errors. */
  lookup(): Observable<City | null> {
    return this.location.locate().pipe(switchMap((at) => (at ? this.cityAt(at) : of(null))));
  }

  private cityAt(at: Coordinates): Observable<City | null> {
    return this.reverseGeocoding.placeNames(at).pipe(
      switchMap((names) =>
        findCity(names, at, (name) => this.geocoding.search(name, SEARCH_COUNT)),
      ),
      timeout(SUGGESTION_LOOKUP_TIMEOUT_MS),
      catchError(() => of(null)),
    );
  }
}
