import { City } from '../city.model';

/** One city found for a query, with what the provider knew about the match. */
export interface CityMatch {
  readonly city: City;
  /** Other names the city was found by, e.g. Photon's "Kyiv" for Київ. */
  readonly names: readonly string[];
  /**
   * The provider's first hit. Providers match names we never see (Open-Meteo answers "Tokyo"
   * with "Токіо", Photon answers "Kiev" with "Kyiv") and put their best match first, so it
   * counts as an exact match, unless its name only continues the query (see `rankCities`).
   */
  readonly best: boolean;
}

/** How many cities the search shows. */
export const MAX_RESULTS = 10;

/** `PPL*` codes for places that are not populated any more: abandoned, destroyed, historical. */
const NOT_POPULATED = new Set(['PPLH', 'PPLQ', 'PPLW', 'PPLCH']);

/**
 * A populated place (GeoNames `PPL*`: city, town, village, part of a city), not a mountain,
 * park, airport or region. A city without a feature code is not shown: it cannot be checked.
 */
export function isPopulatedPlace(city: Pick<City, 'featureCode'>): boolean {
  const code = city.featureCode;
  return !!code && code.startsWith('PPL') && !NOT_POPULATED.has(code);
}

/**
 * A name for comparison: case, diacritics and apostrophes ignored, hyphens read as spaces.
 * `"Кам’янець"`, `"кам'янець"` and `"Камʼянець"` are equal; so are `"Tōkyō"` and `"tokyo"`.
 */
export function normalizeName(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/['’ʼ‘`]/g, '')
    .toLowerCase()
    .replace(/[\s-]+/g, ' ')
    .trim();
}

/** 0 for a capital, 1 for a first-level region centre, 2 for a lower admin centre, else 3. */
function adminRank(code: string | undefined): number {
  if (code === 'PPLC') {
    return 0;
  }
  if (code === 'PPLA' || code === 'PPLG') {
    return 1;
  }
  return code?.startsWith('PPLA') ? 2 : 3;
}

interface Ranked {
  readonly city: City;
  exact: boolean;
  readonly order: number;
}

/**
 * The search results for `query`, best first:
 * 1. populated places only (`isPopulatedPlace`);
 * 2. one entry per Open-Meteo id (the first one, marked exact if any duplicate was);
 * 3. exact matches first: the name or another name it was found by equals the query
 *    (`normalizeName`), or it is a provider's best match whose names do not just continue the
 *    query (for «Кам'янець», Photon's best match Кам'янець-Подільський is a longer name, not
 *    another name of Кам'янець);
 * 4. then capital, region centre, lower admin centre, other;
 * 5. then larger population (missing counts as 0);
 * 6. then the order of `matches` (providers' own order).
 * At most `max` cities.
 */
export function rankCities(
  query: string,
  matches: readonly CityMatch[],
  max = MAX_RESULTS,
): City[] {
  const wanted = normalizeName(query);
  const byId = new Map<number, Ranked>();
  matches.forEach((match, order) => {
    if (!isPopulatedPlace(match.city)) {
      return;
    }
    const names = [match.city.name, ...match.names].map(normalizeName);
    const exact =
      names.includes(wanted) || (match.best && !names.some((name) => name.startsWith(wanted)));
    const seen = byId.get(match.city.id);
    if (seen) {
      seen.exact ||= exact;
    } else {
      byId.set(match.city.id, { city: match.city, exact, order });
    }
  });
  return [...byId.values()]
    .sort(
      (a, b) =>
        Number(b.exact) - Number(a.exact) ||
        adminRank(a.city.featureCode) - adminRank(b.city.featureCode) ||
        (b.city.population ?? 0) - (a.city.population ?? 0) ||
        a.order - b.order,
    )
    .slice(0, max)
    .map((ranked) => ranked.city);
}
