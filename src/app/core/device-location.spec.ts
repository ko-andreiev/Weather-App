import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import {
  DeviceLocation,
  GEOLOCATION,
  LOCATION_TIMEOUT_MS,
  roundCoordinates,
} from './device-location';

/** A `Geolocation` that answers `getCurrentPosition` the way a test says. */
function fakeGeolocation(
  answer: (success: PositionCallback, error: PositionErrorCallback) => void,
): Geolocation & { options: PositionOptions[] } {
  const options: PositionOptions[] = [];
  return {
    options,
    getCurrentPosition: (success, error, opts) => {
      options.push(opts ?? {});
      answer(success, error ?? (() => undefined));
    },
    watchPosition: () => 0,
    clearWatch: () => undefined,
  };
}

function position(latitude: number, longitude: number): GeolocationPosition {
  return { coords: { latitude, longitude } } as GeolocationPosition;
}

function positionError(code: number): GeolocationPositionError {
  return { code, message: '' } as GeolocationPositionError;
}

function locateWith(geolocation: Geolocation | null) {
  TestBed.configureTestingModule({ providers: [{ provide: GEOLOCATION, useValue: geolocation }] });
  return firstValueFrom(TestBed.inject(DeviceLocation).locate());
}

describe('roundCoordinates', () => {
  it('rounds to 2 decimal places (about 1 km)', () => {
    expect(roundCoordinates({ latitude: 50.454661, longitude: 30.523801 })).toEqual({
      latitude: 50.45,
      longitude: 30.52,
    });
    expect(roundCoordinates({ latitude: 35.68951, longitude: 139.69171 })).toEqual({
      latitude: 35.69,
      longitude: 139.69,
    });
  });

  it('handles the southern and western hemispheres without a negative zero', () => {
    expect(roundCoordinates({ latitude: -33.86882, longitude: -0.001 })).toEqual({
      latitude: -33.87,
      longitude: 0,
    });
    expect(Object.is(roundCoordinates({ latitude: 0, longitude: -0.001 }).longitude, 0)).toBe(true);
  });
});

describe('DeviceLocation', () => {
  it('emits the position rounded to about 1 km', async () => {
    const geolocation = fakeGeolocation((success) => success(position(50.454661, 30.523801)));

    expect(await locateWith(geolocation)).toEqual({ latitude: 50.45, longitude: 30.52 });
  });

  it('asks for a low-accuracy position with a timeout', async () => {
    const geolocation = fakeGeolocation((success) => success(position(50, 30)));

    await locateWith(geolocation);

    expect(geolocation.options).toEqual([
      expect.objectContaining({ enableHighAccuracy: false, timeout: LOCATION_TIMEOUT_MS }),
    ]);
  });

  it.each([
    ['permission denied', 1],
    ['position unavailable', 2],
    ['timeout', 3],
  ])('emits null on %s', async (_, code) => {
    const geolocation = fakeGeolocation((_success, error) => error(positionError(code)));

    expect(await locateWith(geolocation)).toBeNull();
  });

  it('emits null when the browser has no Geolocation API', async () => {
    expect(await locateWith(null)).toBeNull();
  });

  it('emits null when the browser throws instead of answering', async () => {
    const geolocation = fakeGeolocation(() => {
      throw new Error('blocked by policy');
    });

    expect(await locateWith(geolocation)).toBeNull();
  });
});
