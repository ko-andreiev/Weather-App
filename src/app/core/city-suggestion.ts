import { Service, computed, inject, signal } from '@angular/core';
import { Observable, catchError, of, switchMap, timeout } from 'rxjs';
import { isPopulatedPlace } from './city-search/ranking';
import { City } from './city.model';
import { DeviceLocation } from './device-location';
import { Coordinates } from './forecast.model';
import { PlaceResolver } from './place-resolver';
import { ReverseGeocodingClient } from './reverse-geocoding-client';

/** Gives up on the place lookup (BigDataCloud and Open-Meteo together) after this long. */
export const SUGGESTION_LOOKUP_TIMEOUT_MS = 15_000;

/**
 * Suggests the city the device is in: device location (rounded to about 1 km) → the places that
 * contain it, from BigDataCloud → the smallest of them that is a settlement in Open-Meteo, found
 * by its GeoNames id (`PlaceResolver`). Runs once per visit.
 *
 * The ids matter in big cities split into districts: in central Lviv BigDataCloud names only the
 * raion ("Львівський район") and the city district ("Галицький район (Львів)"), and the city
 * itself is only in its hierarchy. When no id leads to a settlement, the nearest Open-Meteo
 * settlement named like BigDataCloud's `city` or `locality` is used.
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
    return this.reverseGeocoding.place(at).pipe(
      switchMap(({ geonameIds, names }) =>
        this.places
          .resolveIds(geonameIds, at, isPopulatedPlace)
          .pipe(
            switchMap((city) =>
              city ? of(city) : this.places.resolve(names, at, isPopulatedPlace),
            ),
          ),
      ),
      timeout(SUGGESTION_LOOKUP_TIMEOUT_MS),
      catchError(() => of(null)),
    );
  }
}
