import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { NEVER, Observable, firstValueFrom, of, throwError } from 'rxjs';
import { City } from '../city.model';
import { GeocodingClient } from '../geocoding-client';
import { RESOLVE_SEARCH_COUNT } from '../place-resolver';
import {
  CityFinder,
  MAX_PHOTON_LOOKUPS,
  OPEN_METEO_SEARCH_COUNT,
  PHOTON_BUDGET_MS,
} from './city-finder';
import { PHOTON_LIMIT, PhotonClient, toPlaceHits } from './photon-client';
import { PlaceHit } from './place-search-provider';
import {
  KAMIANETS,
  KAMIANETS_PODILSKYI,
  KAMIANETS_RESULTS,
  HASKOVO_RESULTS,
  KHARKIV,
  KHARKIV_RESULTS,
  KHARKOV_RESULTS,
  KIEL,
  KIEV_RESULTS,
  HASKOVO,
  KYIV_CAPITAL,
  KYIV_RESULTS,
  LEMBERG_RESULTS,
  LVIV,
  LVIV_RESULTS,
  PHOTON_KAMIANETS,
  PHOTON_KHARKOV_RESPONSE,
  PHOTON_KIEV,
  PHOTON_KYIV,
  PHOTON_LEMBERG,
  PHOTON_TOKIO,
  photonHit,
  TOKIO_RESULTS,
  TOKYO_CAPITAL,
  TOKYO_RESULTS,
  place,
} from './search.fixtures';

/** What Open-Meteo answers for each name. Unknown names get `[]`. */
const OPEN_METEO: Record<string, City[]> = {
  Kiev: KIEV_RESULTS,
  Kyiv: KYIV_RESULTS,
  Київ: KYIV_RESULTS,
  Kiel: [KIEL],
  Tokio: TOKIO_RESULTS,
  Tokyo: TOKYO_RESULTS,
  Lemberg: LEMBERG_RESULTS,
  Lviv: LVIV_RESULTS,
  "Кам'янець": KAMIANETS_RESULTS,
  Kharkov: KHARKOV_RESULTS,
  Kharkiv: KHARKIV_RESULTS,
  Haskovo: HASKOVO_RESULTS,
};

const PHOTON: Record<string, PlaceHit[]> = {
  Kiev: PHOTON_KIEV,
  Kyiv: PHOTON_KYIV,
  Київ: PHOTON_KYIV,
  Tokio: PHOTON_TOKIO,
  Lemberg: PHOTON_LEMBERG,
  "Кам'янець": PHOTON_KAMIANETS,
  // The recorded answer has 10 hits; Photon returns no more than it was asked for.
  Kharkov: toPlaceHits(PHOTON_KHARKOV_RESPONSE).slice(0, PHOTON_LIMIT),
};

describe('CityFinder', () => {
  let openMeteoCalls: [string, number | undefined][];
  let photonCalls: string[];
  let openMeteo: (name: string) => Observable<City[]>;
  let photon: (query: string) => Observable<PlaceHit[]>;

  beforeEach(() => {
    openMeteoCalls = [];
    photonCalls = [];
    openMeteo = (name) => of(OPEN_METEO[name] ?? []);
    photon = (query) => of(PHOTON[query] ?? []);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: GeocodingClient,
          useValue: {
            search: (name: string, count?: number) => {
              openMeteoCalls.push([name, count]);
              return openMeteo(name);
            },
          },
        },
        {
          provide: PhotonClient,
          useValue: {
            search: (query: string) => {
              photonCalls.push(query);
              return photon(query);
            },
          },
        },
      ],
    });
  });

  function search(query: string): Promise<City[]> {
    return firstValueFrom(TestBed.inject(CityFinder).search(query));
  }

  describe('alternative names through Photon', () => {
    it('finds the capital Київ for «Kiev» and puts it first', async () => {
      const cities = await search('Kiev');

      expect(cities[0]).toBe(KYIV_CAPITAL);
      expect(cities[0].id).toBe(703448);
    });

    it('finds Токіо for «Tokio» and puts it first', async () => {
      const cities = await search('Tokio');

      expect(cities[0]).toBe(TOKYO_CAPITAL);
      expect(cities[0].id).toBe(1850147);
    });

    it('finds Харків for «Kharkov», though Photon has it only after seven villages (#29)', async () => {
      const cities = await search('Kharkov');

      expect(cities).toContain(KHARKIV);
      expect(openMeteoCalls).toContainEqual(['Kharkiv', RESOLVE_SEARCH_COUNT]);
    });

    it('puts Харків first for «Kharkov» and leaves out Haskovo, a fuzzy spelling (#30)', async () => {
      const cities = await search('Kharkov');

      expect(cities[0]).toBe(KHARKIV);
      expect(cities).not.toContain(HASKOVO);
      expect(openMeteoCalls).not.toContainEqual(['Haskovo', RESOLVE_SEARCH_COUNT]);
    });

    it('leaves out Kiel, a fuzzy spelling, for «Kiev» (#30)', async () => {
      const cities = await search('Kiev');

      expect(cities[0]).toBe(KYIV_CAPITAL);
      expect(cities).not.toContain(KIEL);
    });

    it('finds Львів for «Lemberg»', async () => {
      const cities = await search('Lemberg');

      expect(cities).toContain(LVIV);
      // Exact names come first: the villages named Lemberg, then Lviv, the largest of the rest.
      expect(cities.map((city) => city.name)).toEqual(['Lemberg', 'Lemberg', 'Lemberg', 'Львів']);
    });
  });

  it('asks both providers once, in parallel, with the counts it needs', async () => {
    await search('  Kiev ');

    expect(photonCalls).toEqual(['Kiev']);
    expect(openMeteoCalls[0]).toEqual(['Kiev', OPEN_METEO_SEARCH_COUNT]);
  });

  it("looks up only Photon's first hit when it is also its first city («Kiev»)", async () => {
    await search('Kiev');

    // Kieve and Kievskoye are villages, Kiel a fuzzy spelling.
    expect(openMeteoCalls).toEqual([
      ['Kiev', OPEN_METEO_SEARCH_COUNT],
      ['Kyiv', RESOLVE_SEARCH_COUNT],
    ]);
  });

  it(`sends at most ${MAX_PHOTON_LOOKUPS} extra Open-Meteo searches: Photon's first hit and first city`, async () => {
    photon = () =>
      of([
        photonHit('Kievka', 10, 10, 'village'),
        photonHit('Kievsk', 20, 20, 'town'),
        photonHit('Kievgrad', 30, 30),
        photonHit('Kievopol', 40, 40),
      ]);

    await search('Kiev');

    expect(openMeteoCalls).toEqual([
      ['Kiev', OPEN_METEO_SEARCH_COUNT],
      ['Kievka', RESOLVE_SEARCH_COUNT],
      ['Kievgrad', RESOLVE_SEARCH_COUNT],
    ]);
  });

  it('sends no extra search when Photon finds the same places as Open-Meteo («Київ»)', async () => {
    const cities = await search('Київ');

    expect(openMeteoCalls).toEqual([['Київ', OPEN_METEO_SEARCH_COUNT]]);
    expect(cities[0]).toBe(KYIV_CAPITAL);
  });

  it("keeps the exact name first when Photon's best match only continues it («Кам'янець»)", async () => {
    const cities = await search("Кам'янець");

    expect(cities).toEqual([KAMIANETS, KAMIANETS_PODILSKYI]);
    expect(openMeteoCalls).toHaveLength(1);
  });

  it('shows a city found by both providers once', async () => {
    const cities = await search('Kyiv');

    expect(cities.filter((city) => city.id === KYIV_CAPITAL.id)).toHaveLength(1);
    expect(cities.map((city) => city.id)).toEqual([703448, 704213]);
  });

  it('resolves a Photon hit only to a populated place', async () => {
    // The airport is nearer to Photon's point than the city in this made-up answer.
    const airport = place(1, 'Lviv', 'AIRP', undefined, 49.842, 24.032);
    OPEN_METEO['Lviv'] = [airport, ...LVIV_RESULTS];
    try {
      const cities = await search('Lemberg');

      expect(cities).toContain(LVIV);
      expect(cities).not.toContain(airport);
    } finally {
      OPEN_METEO['Lviv'] = LVIV_RESULTS;
    }
  });

  describe('when Photon fails', () => {
    it('shows Open-Meteo results only, still ranked, on an error', async () => {
      photon = () => throwError(() => new HttpErrorResponse({ status: 503 }));

      const cities = await search('Tokyo');

      expect(cities[0]).toBe(TOKYO_CAPITAL);
      expect(cities.map((city) => city.featureCode)).not.toContain('AIRH');
    });

    it(`shows Open-Meteo results only when Photon does not answer in ${PHOTON_BUDGET_MS} ms`, async () => {
      vi.useFakeTimers();
      try {
        photon = () => NEVER;
        let cities: City[] | undefined;
        void search('Kiev').then((found) => (cities = found));

        await vi.advanceTimersByTimeAsync(PHOTON_BUDGET_MS - 1);
        expect(cities).toBeUndefined();
        await vi.advanceTimersByTimeAsync(1);

        expect(cities?.map((city) => city.id)).toEqual([827619, 2890943, 6697077]);
      } finally {
        vi.useRealTimers();
      }
    });

    it('drops a Photon hit whose Open-Meteo lookup fails, keeps the rest', async () => {
      openMeteo = (name) =>
        name === 'Kyiv'
          ? throwError(() => new HttpErrorResponse({ status: 0 }))
          : of(OPEN_METEO[name] ?? []);

      const cities = await search('Kiev');

      expect(cities).not.toContain(KYIV_CAPITAL);
      expect(cities.map((city) => city.id)).toEqual([827619, 2890943, 6697077]);
    });
  });

  it('passes an Open-Meteo error through, for the error message', async () => {
    const error = new HttpErrorResponse({ status: 0 });
    openMeteo = () => throwError(() => error);

    await expect(search('Kiev')).rejects.toBe(error);
  });

  it('emits [] for a blank query without a request', async () => {
    expect(await search('   ')).toEqual([]);
    expect(openMeteoCalls).toEqual([]);
    expect(photonCalls).toEqual([]);
  });
});
