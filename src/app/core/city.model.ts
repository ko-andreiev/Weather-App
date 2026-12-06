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
   * often in Latin ("Drohobytskyi Raion"). Shown for ordinary settlements (`cityDistrict`).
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
  /**
   * GeoNames feature code, e.g. "PPLC" (capital), "PPLA" (region centre), "PPL" (town or
   * village), "MT" (mountain). Ranks search results and decides whether the district is shown.
   * Stored, but missing in cities stored before it was (`FavoriteFeatureCodes` fills it in).
   */
  readonly featureCode?: string;
  /** Used to rank search results; not stored. Missing for many small places. */
  readonly population?: number;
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
  feature_code?: string;
  population?: number;
}

/** Response of `/v1/search`. `results` is omitted when nothing matches. */
export interface GeocodingApiSearchResponse {
  results?: GeocodingApiLocation[];
}

/** A copy with only the known `City` fields, so nothing extra ends up in storage. */
export function storedCity(city: City): City {
  return {
    id: city.id,
    name: city.name,
    admin1: city.admin1,
    admin2: city.admin2,
    country: city.country,
    countryCode: city.countryCode,
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: city.timezone,
    featureCode: city.featureCode,
  };
}

/** A `City` read back from storage, checked field by field. `null` if it cannot be shown or opened. */
export function parseStoredCity(raw: unknown): City | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const item = raw as Record<string, unknown>;
  const { id, name, latitude, longitude, timezone } = item;
  if (
    typeof id !== 'number' ||
    !Number.isInteger(id) ||
    id <= 0 ||
    typeof name !== 'string' ||
    !name ||
    typeof latitude !== 'number' ||
    !Number.isFinite(latitude) ||
    typeof longitude !== 'number' ||
    !Number.isFinite(longitude) ||
    typeof timezone !== 'string' ||
    !timezone
  ) {
    return null;
  }
  return {
    id,
    name,
    admin1: optionalText(item['admin1']),
    admin2: optionalText(item['admin2']),
    country: optionalText(item['country']),
    countryCode: optionalText(item['countryCode']),
    latitude,
    longitude,
    timezone,
    featureCode: optionalText(item['featureCode']),
  };
}

function optionalText(value: unknown): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}
