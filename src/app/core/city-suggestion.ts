import { Service, computed, inject, signal } from '@angular/core';
import { Observable, catchError, of, switchMap, timeout } from 'rxjs';
import { City } from './city.model';
import { DeviceLocation } from './device-location';
import { Coordinates } from './forecast.model';
import { PlaceResolver } from './place-resolver';
import { ReverseGeocodingClient } from './reverse-geocoding-client';

/** Gives up on the place lookup (BigDataCloud and Open-Meteo together) after this long. */
export const SUGGESTION_LOOKUP_TIMEOUT_MS = 15_000;

/**
 * Suggests the city the device is in: device location (rounded to about 1 km) → place names
 * from BigDataCloud → the nearest Open-Meteo city with that name (`PlaceResolver`). Runs once
 * per visit.
 *
 * Every failure ends in "no suggestion": no Geolocation API, denied permission, timeout, no
 * place name, no Open-Meteo city nearby, BigDataCloud or Open-Meteo down. The suggestion is a
 * shortcut, the search works without it, so a failure is not worth an error message.
 */
@Service()
export class CitySuggestion {
  private readonly location = inject(DeviceLocation);
  private readonly reverseGeocoding = inject(ReverseGeocodingClient);
  private readonly places = inject(PlaceResolver);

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
      switchMap((names) => this.places.resolve(names, at)),
      timeout(SUGGESTION_LOOKUP_TIMEOUT_MS),
      catchError(() => of(null)),
    );
  }
}
