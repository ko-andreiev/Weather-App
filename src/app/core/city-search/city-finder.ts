import { Service, inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, shareReplay, switchMap, timeout } from 'rxjs';
import { City } from '../city.model';
import { GeocodingClient } from '../geocoding-client';
import { PlaceResolver, nearestCity } from '../place-resolver';
import { PhotonClient } from './photon-client';
import { PlaceHit, PlaceSearchProvider } from './place-search-provider';
import { CityMatch, isPopulatedPlace, normalizeName, rankCities } from './ranking';

/** Open-Meteo hits to ask for. More than shown: mountains, parks and airports are dropped. */
export const OPEN_METEO_SEARCH_COUNT = 20;

/**
 * Photon and the Open-Meteo lookups it needs must finish within this long, or the search shows
 * Open-Meteo results only. Photon usually answers in about 0.2 s. Shorter than the search
 * timeout (`SEARCH_TIMEOUT_MS`), so a slow Photon never turns into an error.
 */
export const PHOTON_BUDGET_MS = 3_000;

/** At most this many extra Open-Meteo searches per query, to resolve Photon hits. */
export const MAX_PHOTON_LOOKUPS = 2;

/**
 * A Photon hit this close to an Open-Meteo hit for the same query is that city, no lookup
 * needed. Names cannot be compared (Photon "Kyiv", Open-Meteo "Київ"), so this is tighter than
 * the resolver's radius. Photon and Open-Meteo put Tokyo 7 km apart, Kyiv and Lviv under 1 km.
 */
export const SAME_PLACE_KM = 10;

/** Open-Meteo search as a `PlaceSearchProvider`: every hit already is a city. */
@Service()
export class OpenMeteoPlaces implements PlaceSearchProvider {
  private readonly geocoding = inject(GeocodingClient);

  search(query: string): Observable<PlaceHit[]> {
    return this.geocoding.search(query, OPEN_METEO_SEARCH_COUNT).pipe(
      map((cities) =>
        cities.map((city) => ({
          name: city.name,
          latitude: city.latitude,
          longitude: city.longitude,
          city,
        })),
      ),
    );
  }
}

/**
 * City search: the only thing the search UI calls. Asks Open-Meteo and Photon in parallel and
 * returns Open-Meteo cities (the city page and favorites need their ids), ranked by `rankCities`.
 *
 * - Open-Meteo is required: its errors are passed through, for `Connectivity.classify`.
 * - Photon adds what Open-Meteo cannot match: alternative names (Kiev, Tokio, Lemberg). It is
 *   optional: an error, or no answer within `PHOTON_BUDGET_MS`, leaves Open-Meteo results only.
 * - A Photon hit becomes an Open-Meteo city: the Open-Meteo hit within `SAME_PLACE_KM`, or else
 *   `PlaceResolver` (the same rule as geolocation). That extra Open-Meteo search is sent only
 *   for Photon's first hit or a city or town, not for a name equal to the query (Open-Meteo has
 *   just searched it), at most `MAX_PHOTON_LOOKUPS` per query.
 *
 * Requests per query: one Open-Meteo, one Photon, and up to `MAX_PHOTON_LOOKUPS` Open-Meteo.
 */
@Service()
export class CityFinder {
  private readonly openMeteo = inject(OpenMeteoPlaces);
  private readonly photon = inject(PhotonClient);
  private readonly places = inject(PlaceResolver);

  /** Cities for `query`, best first. Emits `[]` for a blank query without a request. */
  search(query: string): Observable<City[]> {
    const name = query.trim();
    if (!name) {
      return of([]);
    }
    const openMeteo = this.openMeteo
      .search(name)
      .pipe(shareReplay({ bufferSize: 1, refCount: true }));
    const photon = this.photon.search(name).pipe(
      switchMap((hits) => openMeteo.pipe(switchMap((found) => this.resolve(name, hits, found)))),
      timeout({ first: PHOTON_BUDGET_MS }),
      catchError(() => of([])),
    );
    return forkJoin([openMeteo, photon]).pipe(
      map(([found, extra]) => rankCities(name, [...toMatches(found), ...extra])),
    );
  }

  /** Photon hits as Open-Meteo cities. Hits that cannot be resolved are left out. */
  private resolve(
    query: string,
    hits: readonly PlaceHit[],
    openMeteoHits: readonly PlaceHit[],
  ): Observable<CityMatch[]> {
    const known = openMeteoHits
      .flatMap((hit) => (hit.city ? [hit.city] : []))
      .filter(isPopulatedPlace);
    const searched = new Set([normalizeName(query)]);
    let lookups = 0;
    const matches = hits.map((hit, i): Observable<CityMatch | null> => {
      const best = i === 0;
      const toMatch = (city: City | null): CityMatch | null =>
        city ? { city, names: [hit.name], best } : null;
      const nearby = nearestCity(known, hit, SAME_PLACE_KM);
      if (nearby) {
        return of(toMatch(nearby));
      }
      const name = normalizeName(hit.name);
      if (!(best || hit.major) || searched.has(name) || lookups >= MAX_PHOTON_LOOKUPS) {
        return of(null);
      }
      searched.add(name);
      lookups++;
      return this.places.resolve([hit.name], hit, isPopulatedPlace).pipe(
        map(toMatch),
        catchError(() => of(null)),
      );
    });
    return matches.length
      ? forkJoin(matches).pipe(map((list) => list.filter((match) => match !== null)))
      : of([]);
  }
}

/** Hits that are cities, the first one marked as the provider's best match. */
function toMatches(hits: readonly PlaceHit[]): CityMatch[] {
  return hits.flatMap((hit, i) => (hit.city ? [{ city: hit.city, names: [], best: i === 0 }] : []));
}
