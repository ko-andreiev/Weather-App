import { City } from '../city.model';
import {
  CityMatch,
  MAX_RESULTS,
  isPopulatedPlace,
  nameKey,
  normalizeName,
  rankCities,
  relatesTo,
} from './ranking';
import {
  KIEV_RESULTS,
  KYIV_ALL_RESULTS,
  KYIV_CAPITAL,
  TOKYO_CAPITAL,
  TOKYO_RESULTS,
  place,
} from './search.fixtures';

/** Matches in provider order, the first one marked best, as `CityFinder` builds them. */
function fromProvider(cities: readonly City[], names: string[] = []): CityMatch[] {
  return cities.map((city, i) => ({ city, names, best: i === 0 }));
}

const ids = (cities: readonly City[]) => cities.map((city) => city.id);

describe('isPopulatedPlace', () => {
  it('keeps cities, towns and villages', () => {
    for (const code of ['PPL', 'PPLC', 'PPLA', 'PPLA2', 'PPLA4', 'PPLL', 'PPLG']) {
      expect(isPopulatedPlace({ featureCode: code })).toBe(true);
    }
  });

  it('drops districts, other features, abandoned places and places without a code', () => {
    for (const code of ['PPLX', 'MT', 'PRK', 'AIRH', 'AIRP', 'ADM1', 'PPLQ', 'PPLW', 'PPLH']) {
      expect(isPopulatedPlace({ featureCode: code })).toBe(false);
    }
    expect(isPopulatedPlace({})).toBe(false);
  });
});

describe('normalizeName', () => {
  it('ignores the apostrophe variant', () => {
    const expected = normalizeName("Кам'янець");
    expect(normalizeName('Кам’янець')).toBe(expected);
    expect(normalizeName('Камʼянець')).toBe(expected);
    expect(normalizeName('Камянець')).toBe(expected);
  });

  it('ignores case, diacritics, hyphens and extra spaces', () => {
    expect(normalizeName('  Tōkyō ')).toBe('tokyo');
    expect(normalizeName('КИЇВ')).toBe(normalizeName('київ'));
    expect(normalizeName('Нью-Йорк')).toBe(normalizeName('нью  йорк'));
  });
});

describe('nameKey', () => {
  it('gives the same key to spellings of one name, in Latin and Cyrillic', () => {
    for (const group of [
      ['Kiev', 'Kyiv', 'Київ', 'Киев'],
      ['Kharkov', 'Kharkiv', 'Харків', 'Харьков'],
      ['Tokio', 'Tokyo', 'Токіо', 'Tōkyō'],
      ['Odessa', 'Odesa', 'Одеса'],
      ['Hamburg', 'Гамбург'],
      ['Washington', 'Вашингтон'],
      ['Moscow', 'Москоу'],
    ]) {
      expect(new Set(group.map(nameKey)).size, group.join(', ')).toBe(1);
    }
  });

  it('gives different keys to different names', () => {
    expect(nameKey('Kiel')).not.toBe(nameKey('Kiev'));
    expect(nameKey('Haskovo')).not.toBe(nameKey('Kharkov'));
    expect(nameKey('Odense')).not.toBe(nameKey('Odessa'));
  });
});

describe('relatesTo', () => {
  it('accepts other spellings and longer names', () => {
    expect(relatesTo('Kiev', 'Київ')).toBe(true);
    expect(relatesTo('Kyiv', 'Kyyivka')).toBe(true);
    expect(relatesTo('Київ', 'Kyyivs’ke')).toBe(true);
    expect(relatesTo('Kharkov', 'Харків')).toBe(true);
    expect(relatesTo('Kiev', 'De Kieviet')).toBe(true);
    expect(relatesTo('Odessa', 'Нова Одеса')).toBe(true);
  });

  it('rejects fuzzy matches (issue #30)', () => {
    expect(relatesTo('Tokyo', 'Tonggŏch’ado-ri')).toBe(false);
    expect(relatesTo('Kiev', 'Kiel')).toBe(false);
    expect(relatesTo('Kiev', 'Krevo')).toBe(false);
    expect(relatesTo('Kharkov', 'Haskovo')).toBe(false);
    expect(relatesTo('Kharkov', 'Kharko')).toBe(false);
  });
});

describe('rankCities', () => {
  it('puts the capital first and drops the heliport, parks, mountains and fuzzy matches (Tokyo)', () => {
    const ranked = rankCities('Tokyo', fromProvider(TOKYO_RESULTS));

    expect(ranked[0]).toBe(TOKYO_CAPITAL);
    // Not Tonggŏch’ado-ri (1834300), an unrelated name Open-Meteo matched (issue #30).
    expect(ids(ranked)).toEqual([1850147, 2085290, 7945384]);
    expect(ranked.map((city) => city.featureCode)).not.toContain('MT');
  });

  it('drops districts and quarters (Kyiv, issue #30)', () => {
    const ranked = rankCities('Kyiv', fromProvider(KYIV_ALL_RESULTS));

    expect(ranked[0]).toBe(KYIV_CAPITAL);
    expect(ranked.map((city) => city.featureCode)).not.toContain('PPLX');
    expect(ranked.map((city) => city.name)).not.toContain('Київський район');
    expect(ranked.map((city) => city.name)).not.toContain('Київський квартал');
    expect(ids(ranked)).toEqual([
      703448, 704213, 11566495, 700711, 8630638, 705710, 705718, 9187126,
    ]);
  });

  it('keeps an unrelated name only when a provider vouches for it', () => {
    const lviv = place(1, 'Львів', 'PPLA', 717273, 0, 0);
    const kiel = place(2, 'Кіль', 'PPLA', 252668, 0, 0);
    const matches: CityMatch[] = [
      { city: place(3, 'Lemberg', 'PPL', 1511, 0, 0), names: [], best: true },
      { city: lviv, names: ['Lviv'], best: false, vouched: true },
      { city: kiel, names: ['Kiel'], best: false },
    ];

    expect(ids(rankCities('Lemberg', matches))).toEqual([3, 1]);
  });

  it('puts an equal name first, then one that sounds the same, then the rest', () => {
    const matches = fromProvider([
      place(1, 'Kievskiy', 'PPLA', 1_000_000, 0, 0),
      place(2, 'Kieve', 'PPL', 164, 0, 0),
      place(3, 'Kiev', 'PPL', 1, 0, 0),
    ]).map((match) => ({ ...match, best: false }));

    expect(ids(rankCities('Kiev', matches))).toEqual([3, 2, 1]);
  });

  it("does not count a provider's best match with a near spelling as exact (Kharko for «Kharkov»)", () => {
    const kharko = place(1, 'Kharko', 'PPL', undefined, 0, 0);
    const kharkiv = place(2, 'Харків', 'PPLA', 1421125, 0, 0);
    const matches: CityMatch[] = [
      { city: kharko, names: [], best: true },
      { city: kharkiv, names: ['Kharkiv'], best: false },
    ];

    expect(ids(rankCities('Kharkov', matches))).toEqual([2, 1]);
  });

  it('puts exact matches before other matches', () => {
    const big = place(1, 'Kievskiy', 'PPLA', 1_000_000, 0, 0);
    const exact = place(2, 'Kiev', 'PPL', 1, 0, 0);
    const matches = [
      { city: big, names: [], best: false },
      { city: exact, names: [], best: false },
    ];

    expect(ids(rankCities('kiev', matches))).toEqual([2, 1]);
  });

  it('counts another name the city was found by as exact (Photon "Tokyo" for Токіо)', () => {
    const village = place(2, 'Tokyo', 'PPL', undefined, 0, 0);
    const matches: CityMatch[] = [
      { city: village, names: [], best: false },
      { city: TOKYO_CAPITAL, names: ['Tokyo'], best: false },
    ];

    expect(ids(rankCities('tokyo', matches))).toEqual([1850147, 2]);
  });

  it("counts a provider's best match as exact (Photon finds Kyiv for «Kiev»)", () => {
    const matches = [
      ...fromProvider(KIEV_RESULTS),
      { city: KYIV_CAPITAL, names: ['Kyiv'], best: true },
    ];

    expect(rankCities('Kiev', matches)[0]).toBe(KYIV_CAPITAL);
  });

  it("does not count a provider's best match that only continues the query", () => {
    const exact = place(1, "Кам'янець", 'PPLA2', 5675, 0, 0);
    const longer = place(2, 'Кам’янець-Подільський', 'PPLA2', 97908, 0, 0);
    const matches: CityMatch[] = [
      { city: longer, names: ['Kamianets-Podilskyi'], best: true },
      { city: exact, names: [], best: false },
    ];

    expect(ids(rankCities('Камʼянець', matches))).toEqual([1, 2]);
  });

  it('orders by capital, region centre, lower admin centre, then population, then order', () => {
    const matches = fromProvider([
      place(1, 'A', 'PPL', 500_000, 0, 0),
      place(2, 'A', 'PPLA2', 5_000, 0, 0),
      place(3, 'A', 'PPL', undefined, 0, 0),
      place(4, 'A', 'PPLA', 10, 0, 0),
      place(5, 'A', 'PPLC', 1, 0, 0),
      place(6, 'A', 'PPL', undefined, 0, 0),
    ]);

    expect(ids(rankCities('a', matches))).toEqual([5, 4, 2, 1, 3, 6]);
  });

  it('keeps one entry per Open-Meteo id, exact if any duplicate was', () => {
    const matches: CityMatch[] = [
      { city: place(9, 'Kievka', 'PPL', 10, 0, 0), names: [], best: false },
      { city: KYIV_CAPITAL, names: [], best: false },
      { city: KYIV_CAPITAL, names: ['Kiev'], best: false },
    ];

    expect(ids(rankCities('kiev', matches))).toEqual([703448, 9]);
  });

  it(`returns at most ${MAX_RESULTS} cities`, () => {
    const many = Array.from({ length: 15 }, (_, i) => place(i + 1, 'A', 'PPL', i, 0, 0));

    expect(rankCities('a', fromProvider(many))).toHaveLength(MAX_RESULTS);
  });

  it('returns nothing when no match is a populated place', () => {
    expect(rankCities('Tokyo Heliport', fromProvider(TOKYO_RESULTS.slice(6)))).toEqual([]);
  });
});
