import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Coordinates } from './forecast.model';

/** BigDataCloud reverse geocoding, free client-side endpoint. No API key. */
export const REVERSE_GEOCODING_API_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

/** Gives up on BigDataCloud after this long. */
export const REVERSE_GEOCODING_TIMEOUT_MS = 6_000;

/** BigDataCloud's `adminLevel` of a country. */
const COUNTRY_ADMIN_LEVEL = 2;

/**
 * One place in BigDataCloud's `localityInfo` (only the fields we use). `geonameId` is the GeoNames
 * id, which is also the Open-Meteo geocoding id.
 */
export interface LocalityInfoEntry {
  name?: string;
  /** Position in the hierarchy: the larger, the smaller the place (continent 1, city district 11). */
  order?: number;
  /** Administrative level: 2 is a country. Only in `administrative`. */
  adminLevel?: number;
  geonameId?: number | null;
}

/**
 * BigDataCloud reply (only the fields we use). Names are in Ukrainian with
 * `localityLanguage=uk`. Real examples:
 * - Kyiv centre: `city` "Київ", `locality` "Шевченківський район";
 * - Lviv centre: `city` "Львівський район" (the raion), `locality` "Галицький район (Львів)"
 *   (a city district); Львів itself is only in `localityInfo.administrative`;
 * - Odesa centre: `city` "Одеський район", `locality` "Приморський район"; Одеса is only in
 *   `localityInfo.informative`;
 * - Bila Tserkva: `city` "Білоцерківський район" (the raion), `locality` "Біла Церква";
 * - Tokyo: `city` "Токіо", `locality` "Район Шібуя";
 * - countryside: `city` is the raion, `locality` the hromada ("Прибузька сільська громада");
 * - open sea: both empty.
 */
export interface ReverseGeocodingApiResponse {
  city?: string;
  locality?: string;
  localityInfo?: {
    administrative?: LocalityInfoEntry[];
    informative?: LocalityInfoEntry[];
  };
}

/** What BigDataCloud knows about the place at some coordinates. */
export interface ReversePlace {
  /**
   * GeoNames ids of the places that contain the point, smallest first: city district, city,
   * hromada, raion, region. Districts, councils and regions are among them; the caller picks
   * the settlement.
   */
  readonly geonameIds: readonly number[];
  /** Place names, most likely city name first (see `placeNames`). */
  readonly names: readonly string[];
}

/** Turns coordinates into places. */
@Service()
export class ReverseGeocodingClient {
  private readonly http = inject(HttpClient);

  /**
   * The place at `coordinates`: GeoNames ids and names. Send only rounded coordinates. HTTP and
   * network errors are passed through.
   */
  place({ latitude, longitude }: Coordinates): Observable<ReversePlace> {
    return this.http
      .get<ReverseGeocodingApiResponse>(REVERSE_GEOCODING_API_URL, {
        params: { latitude, longitude, localityLanguage: 'uk' },
        timeout: REVERSE_GEOCODING_TIMEOUT_MS,
      })
      .pipe(map(reversePlace));
  }
}

export function reversePlace(response: ReverseGeocodingApiResponse): ReversePlace {
  return { geonameIds: containingPlaceIds(response), names: placeNames(response) };
}

/** `city`, then `locality`: trimmed, without blanks and duplicates. */
export function placeNames(response: ReverseGeocodingApiResponse): string[] {
  const names = [response.city, response.locality].map((name) => name?.trim() ?? '');
  return [...new Set(names.filter(Boolean))];
}

/**
 * GeoNames ids from `localityInfo` (administrative and informative), smallest place first, without
 * duplicates. Only places inside the country: the country and anything above it (continent) are
 * left out, and so are entries without an id (time zones, postcodes).
 */
export function containingPlaceIds(response: ReverseGeocodingApiResponse): number[] {
  const info = response.localityInfo;
  const entries = [...(info?.administrative ?? []), ...(info?.informative ?? [])];
  const country = info?.administrative?.find((entry) => entry.adminLevel === COUNTRY_ADMIN_LEVEL);
  const below = country?.order ?? -Infinity;
  const ids = entries
    .filter((entry) => (entry.order ?? -Infinity) > below)
    .sort((a, b) => (b.order ?? 0) - (a.order ?? 0))
    .map((entry) => entry.geonameId)
    .filter((id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0);
  return [...new Set(ids)];
}
