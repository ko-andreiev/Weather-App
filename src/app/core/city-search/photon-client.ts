import { HttpClient } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { PlaceHit, PlaceSearchProvider } from './place-search-provider';

/** Photon (komoot, OpenStreetMap data): search as you type. Free, no API key. */
export const PHOTON_API_URL = 'https://photon.komoot.io/api/';

/**
 * Hits to ask for. Photon puts places whose own name matches the query before a city that has
 * it only as another name, however large: «Lemberg» puts four villages and a town before Lviv,
 * the fifth hit; «Kharkov» puts seven villages before Kharkiv, the eighth (issue #29).
 */
export const PHOTON_LIMIT = 10;

/** OpenStreetMap `place=*` values worth an extra Open-Meteo lookup. */
const MAJOR_PLACES = new Set(['city', 'town']);

/** Photon reply, a GeoJSON feature collection (only the fields we use). */
export interface PhotonApiResponse {
  features?: PhotonApiFeature[];
}

export interface PhotonApiFeature {
  /** `coordinates` is `[longitude, latitude]`. */
  geometry?: { coordinates?: number[] };
  /** `osm_value` is the `place=*` value: "city", "town", "village", "province" (Tokyo)… */
  properties?: { name?: string; osm_value?: string };
}

/**
 * Places by name from Photon. Photon also matches alternative and historical names that
 * Open-Meteo lacks: «Kiev» finds Kyiv, «Tokio» Tokyo, «Lemberg» Lviv.
 *
 * Asks for settlements only (`layer=city`, `osm_tag=place`). Names come in English
 * (`lang=en`): Photon has no Ukrainian (`lang=uk` is an error), and its default names are in the
 * local script (東京都), while Open-Meteo finds the English ones.
 */
@Service()
export class PhotonClient implements PlaceSearchProvider {
  private readonly http = inject(HttpClient);

  search(query: string): Observable<PlaceHit[]> {
    return this.http
      .get<PhotonApiResponse>(PHOTON_API_URL, {
        params: { q: query, limit: PHOTON_LIMIT, lang: 'en', layer: 'city', osm_tag: 'place' },
      })
      .pipe(map(toPlaceHits));
  }
}

/** Hits with a name and coordinates, in Photon's order. Anything else is skipped. */
export function toPlaceHits(response: PhotonApiResponse): PlaceHit[] {
  const hits: PlaceHit[] = [];
  for (const feature of response.features ?? []) {
    const name = feature.properties?.name?.trim();
    const [longitude, latitude] = feature.geometry?.coordinates ?? [];
    if (name && Number.isFinite(latitude) && Number.isFinite(longitude)) {
      hits.push({
        name,
        latitude,
        longitude,
        major: MAJOR_PLACES.has(feature.properties?.osm_value ?? ''),
      });
    }
  }
  return hits;
}
