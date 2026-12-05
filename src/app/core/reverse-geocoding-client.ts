import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Coordinates } from './forecast.model';

/** BigDataCloud reverse geocoding, free client-side endpoint. No API key. */
export const REVERSE_GEOCODING_API_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

/** Gives up on BigDataCloud after this long. */
export const REVERSE_GEOCODING_TIMEOUT_MS = 6_000;

/**
 * BigDataCloud reply (only the fields we use). Names are in Ukrainian with
 * `localityLanguage=uk`. Real examples:
 * - Kyiv centre: `city` "Київ", `locality` "Шевченківський район";
 * - Bila Tserkva: `city` "Білоцерківський район" (the raion), `locality` "Біла Церква";
 * - Tokyo: `city` "Токіо", `locality` "Район Шібуя";
 * - countryside: `city` is the raion, `locality` the hromada ("Прибузька сільська громада");
 * - open sea: both empty.
 */
export interface ReverseGeocodingApiResponse {
  city?: string;
  locality?: string;
}

/** Turns coordinates into place names. */
@Service()
export class ReverseGeocodingClient {
  private readonly http = inject(HttpClient);

  /**
   * Names of the place at `coordinates`, most likely city name first (see `placeNames`). Send
   * only rounded coordinates. HTTP and network errors are passed through.
   */
  placeNames({ latitude, longitude }: Coordinates): Observable<string[]> {
    return this.http
      .get<ReverseGeocodingApiResponse>(REVERSE_GEOCODING_API_URL, {
        params: { latitude, longitude, localityLanguage: 'uk' },
        timeout: REVERSE_GEOCODING_TIMEOUT_MS,
      })
      .pipe(map(placeNames));
  }
}

/** `city`, then `locality`: trimmed, without blanks and duplicates. */
export function placeNames(response: ReverseGeocodingApiResponse): string[] {
  const names = [response.city, response.locality].map((name) => name?.trim() ?? '');
  return [...new Set(names.filter(Boolean))];
}
