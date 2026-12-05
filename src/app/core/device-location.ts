import { InjectionToken, Service, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Coordinates } from './forecast.model';

/** The browser's Geolocation API, or `null` where there is none. Replaced in tests. */
export const GEOLOCATION = new InjectionToken<Geolocation | null>('GEOLOCATION', {
  providedIn: 'root',
  factory: () =>
    typeof navigator !== 'undefined' && 'geolocation' in navigator ? navigator.geolocation : null,
});

/** How long to wait for a position once the user has allowed it. */
export const LOCATION_TIMEOUT_MS = 10_000;

/** A position up to 10 minutes old is good enough to tell the city. */
const LOCATION_MAX_AGE_MS = 10 * 60_000;

/**
 * Rounds to 2 decimal places: about 1 km, enough to tell the city and no more precise than
 * that. Coordinates are rounded before they leave the device.
 */
export function roundCoordinates({ latitude, longitude }: Coordinates): Coordinates {
  return { latitude: round2(latitude), longitude: round2(longitude) };
}

function round2(value: number): number {
  // `+ 0` turns -0 into 0.
  return Math.round(value * 100) / 100 + 0;
}

/** Where the device is, roughly. Asks the browser, which asks the user the first time. */
@Service()
export class DeviceLocation {
  private readonly geolocation = inject(GEOLOCATION);

  /**
   * Emits the device's coordinates rounded to about 1 km, then completes. Emits `null` when the
   * browser has no Geolocation API, the user denied access, the position is unavailable or it
   * took too long. Never errors.
   */
  locate(): Observable<Coordinates | null> {
    const geolocation = this.geolocation;
    if (!geolocation) {
      return of(null);
    }
    return new Observable<Coordinates | null>((subscriber) => {
      const settle = (coordinates: Coordinates | null) => {
        subscriber.next(coordinates);
        subscriber.complete();
      };
      try {
        geolocation.getCurrentPosition(
          (position) => settle(roundCoordinates(position.coords)),
          () => settle(null),
          {
            enableHighAccuracy: false,
            timeout: LOCATION_TIMEOUT_MS,
            maximumAge: LOCATION_MAX_AGE_MS,
          },
        );
      } catch {
        // Some embedded browsers throw instead of calling the error callback.
        settle(null);
      }
    });
  }
}
