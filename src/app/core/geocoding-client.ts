import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { API_TIMEOUT_MS } from './api-timeout';
import { City, GeocodingApiLocation, GeocodingApiSearchResponse } from './city.model';

export const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1';

/** Open-Meteo geocoding: city search and lookup by id, names in Ukrainian. No API key. */
@Service()
export class GeocodingClient {
  private readonly http = inject(HttpClient);

  /**
   * Cities matching `query` (Ukrainian or English), best match first. Several cities may share
   * a name; `admin1` and `country` tell them apart. Emits `[]` when nothing matches, and for a
   * blank query without sending a request. HTTP and network errors are passed through.
   */
  search(query: string, count = 10): Observable<City[]> {
    const name = query.trim();
    if (!name) {
      return of([]);
    }
    return this.http
      .get<GeocodingApiSearchResponse>(`${GEOCODING_API_URL}/search`, {
        params: { name, count, language: 'uk', format: 'json' },
      })
      .pipe(map((response) => (response.results ?? []).map(toCity)));
  }

  /**
   * The city with this geocoding id, as used by the `/city/:id` route. Emits `null` when the id
   * is unknown (Open-Meteo answers 400) or not a positive integer. Other errors are passed through;
   * no answer within `API_TIMEOUT_MS` fails like a network error (status 0).
   */
  getById(id: number): Observable<City | null> {
    if (!Number.isInteger(id) || id <= 0) {
      return of(null);
    }
    return this.http
      .get<GeocodingApiLocation>(`${GEOCODING_API_URL}/get`, {
        params: { id, language: 'uk' },
        timeout: API_TIMEOUT_MS,
      })
      .pipe(
        map(toCity),
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 400
            ? of(null)
            : throwError(() => error),
        ),
      );
  }
}

export function toCity(location: GeocodingApiLocation): City {
  return {
    id: location.id,
    name: location.name,
    admin1: location.admin1,
    admin2: location.admin2,
    country: location.country,
    countryCode: location.country_code,
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone ?? 'UTC',
    featureCode: location.feature_code,
    population: location.population,
  };
}
