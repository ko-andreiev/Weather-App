/** A place picked from Open-Meteo geocoding. Everything the city page needs to show it. */
export interface City {
  /** Open-Meteo geocoding id. Used in the city route: `/city/:id`. */
  readonly id: number;
  /** Name in Ukrainian when Open-Meteo has it, e.g. "Одеса". */
  readonly name: string;
  /** First-level region (oblast, state), e.g. "Одеська Область". Missing for some places. */
  readonly admin1?: string;
  /**
   * Second-level region (raion, county), e.g. "Баштанський район". Missing for many places and
   * sometimes not translated. Only shown to tell apart places with the same name and region.
   */
  readonly admin2?: string;
  /** Country name, e.g. "Україна". Missing for some places. */
  readonly country?: string;
  /** ISO 3166-1 alpha-2 country code, e.g. "UA". */
  readonly countryCode?: string;
  readonly latitude: number;
  readonly longitude: number;
  /** IANA time zone, e.g. "Europe/Kyiv". */
  readonly timezone: string;
}

/** One location as returned by the Open-Meteo geocoding API (only the fields we use). */
export interface GeocodingApiLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  country?: string;
  country_code?: string;
  admin1?: string;
  admin2?: string;
}

/** Response of `/v1/search`. `results` is omitted when nothing matches. */
export interface GeocodingApiSearchResponse {
  results?: GeocodingApiLocation[];
}
