import { Observable } from 'rxjs';
import { City } from '../city.model';

/** One hit of a place search provider. */
export interface PlaceHit {
  /** The provider's name for the place, e.g. "Kyiv" from Photon, "Київ" from Open-Meteo. */
  readonly name: string;
  readonly latitude: number;
  readonly longitude: number;
  /** The Open-Meteo city, when the provider is Open-Meteo. Other hits are resolved to one. */
  readonly city?: City;
  /** OpenStreetMap `place=*` value from Photon: "city", "town", "village", "province" (Tokyo)… */
  readonly osmPlace?: string;
}

/** Finds places by name. */
export interface PlaceSearchProvider {
  /** Hits for `query`, best first. HTTP and network errors are passed through. */
  search(query: string): Observable<readonly PlaceHit[]>;
}
