import { City } from '../city.model';

/** One city found for a query, with what the provider knew about the match. */
export interface CityMatch {
  readonly city: City;
  /** Other names the city was found by, e.g. Photon's "Kyiv" for Київ. */
  readonly names: readonly string[];
  /**
   * The provider's first hit. Providers match names we never see (Open-Meteo answers "Tokyo"
   * with "Токіо", Photon answers "Kiev" with "Kyiv") and put their best match first, so it is
   * shown even when no name relates to the query, and counts as exact unless a name is a
   * near spelling (see `rankCities`).
   */
  readonly best: boolean;
  /**
   * The provider found this city by a name we do not see, and says it is a real answer, not a
   * fuzzy spelling: shown even when no name relates to the query (Photon's Lviv for «Lemberg»,
   * see `CityFinder`). Implied by `best`.
   */
  readonly vouched?: boolean;
}

/** How many cities the search shows. */
export const MAX_RESULTS = 10;

/**
 * `PPL*` codes that are not a settlement to show: places not populated any more (abandoned,
 * destroyed, historical) and `PPLX`, a section of a populated place: a district or a quarter
 * such as «Київський район» in Kharkiv (issue #30).
 */
const NOT_POPULATED = new Set(['PPLH', 'PPLQ', 'PPLW', 'PPLCH', 'PPLX']);

/**
 * A settlement (GeoNames `PPL*`: city, town, village), not a district of one, a mountain, park,
 * airport or region. A city without a feature code is not shown: it cannot be checked.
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

/** Ukrainian and Russian letters as Latin, for `nameKey` (after `normalizeName`). */
const CYRILLIC_TO_LATIN: Readonly<Record<string, string>> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'h',
  ґ: 'g',
  д: 'd',
  е: 'e',
  є: 'ie',
  ж: 'zh',
  з: 'z',
  и: 'y',
  і: 'i',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ь: '',
  ю: 'iu',
  я: 'ia',
  ы: 'y',
  э: 'e',
  ъ: '',
};

/** Consonants that sound alike share a digit (as in Soundex); `g`, `h` and `kh` are one sound. */
const SOUND_GROUPS = ['bfpv', 'cgjkqsxzh', 'dt', 'l', 'mn', 'r'];
const SOUND_OF = new Map(
  SOUND_GROUPS.flatMap((letters, i) => [...letters].map((letter) => [letter, String(i + 1)])),
);
const VOWELS = /[aeiouy]/;

/**
 * How a name sounds, roughly, in any spelling: Latin letters (Cyrillic transliterated), vowels
 * dropped, alike consonants as one digit, repeats merged. "Kiev", "Kyiv" and "Київ" are `21`;
 * "Kharkov", "Kharkiv" and "Харків" are `2621`; "Tokio", "Tokyo" and "Токіо" are `32`.
 * A `w` before a vowel counts as `v` (Washington, Вашингтон), else as a vowel (Moscow).
 */
export function nameKey(text: string): string {
  const latin = [...normalizeName(text)].map((char) => CYRILLIC_TO_LATIN[char] ?? char).join('');
  let key = '';
  [...latin].forEach((char, i) => {
    const sound = char === 'w' ? (VOWELS.test(latin[i + 1] ?? '') ? '1' : '') : SOUND_OF.get(char);
    if (sound && !key.endsWith(sound)) {
      key += sound;
    }
  });
  return key;
}

/**
 * Whether `name` could be what the user typed: the query's `nameKey` starts the key of the name
 * or of one of its later words. «Kiev» relates to Київ, Kyyivka and De Kieviet; «Tokyo» does
 * not relate to Tonggŏch’ado-ri, nor «Kiev» to Kiel (issue #30).
 */
export function relatesTo(query: string, name: string): boolean {
  const wanted = nameKey(query);
  const words = normalizeName(name).split(' ');
  return words.some((_, i) => nameKey(words.slice(i).join(' ')).startsWith(wanted));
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

/** How well a city's names match the query: lower is better. */
const enum Match {
  /** A name equals the query, or the provider's best match is not a near spelling. */
  Exact = 0,
  /** A name sounds the same (`nameKey`): Харків for «Kharkov». */
  SoundsAlike = 1,
  Other = 2,
}

interface Ranked {
  readonly city: City;
  match: Match;
  readonly order: number;
}

/**
 * The search results for `query`, best first:
 * 1. settlements only (`isPopulatedPlace`);
 * 2. related to the query only: the name or another name it was found by `relatesTo` the query,
 *    or a provider vouches for it (`best`, `vouched`). Drops fuzzy matches such as
 *    Tonggŏch’ado-ri for «Tokyo»;
 * 3. one entry per Open-Meteo id (the first one, with the best match of any duplicate);
 * 4. exact matches first: a name equals the query (`normalizeName`), or it is a provider's best
 *    match whose names are not a near spelling, a different but longer or shorter `nameKey`
 *    (for «Кам'янець», Photon's best match Кам'янець-Подільський is a longer name, not another
 *    name of Кам'янець; for «Kharkov», Open-Meteo's best match Kharko is a shorter one);
 *    then names that sound the same (`nameKey`: Харків for «Kharkov»);
 * 5. then capital, region centre, lower admin centre, other;
 * 6. then larger population (missing counts as 0);
 * 7. then the order of `matches` (providers' own order).
 * At most `max` cities.
 */
export function rankCities(
  query: string,
  matches: readonly CityMatch[],
  max = MAX_RESULTS,
): City[] {
  const wanted = normalizeName(query);
  const wantedKey = nameKey(query);
  const byId = new Map<number, Ranked>();
  matches.forEach((match, order) => {
    const names = [match.city.name, ...match.names];
    const vouched = match.best || match.vouched;
    if (
      !isPopulatedPlace(match.city) ||
      !(vouched || names.some((name) => relatesTo(query, name)))
    ) {
      return;
    }
    const keys = names.map(nameKey);
    const near = keys.some(
      (key) => key !== wantedKey && (key.startsWith(wantedKey) || wantedKey.startsWith(key)),
    );
    const quality =
      names.some((name) => normalizeName(name) === wanted) || (match.best && !near)
        ? Match.Exact
        : keys.includes(wantedKey)
          ? Match.SoundsAlike
          : Match.Other;
    const seen = byId.get(match.city.id);
    if (seen) {
      seen.match = Math.min(seen.match, quality);
    } else {
      byId.set(match.city.id, { city: match.city, match: quality, order });
    }
  });
  return [...byId.values()]
    .sort(
      (a, b) =>
        a.match - b.match ||
        adminRank(a.city.featureCode) - adminRank(b.city.featureCode) ||
        (b.city.population ?? 0) - (a.city.population ?? 0) ||
        a.order - b.order,
    )
    .slice(0, max)
    .map((ranked) => ranked.city);
}
