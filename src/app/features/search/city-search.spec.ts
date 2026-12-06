import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Subject, of } from 'rxjs';
import { City } from '../../core/city.model';
import { Connectivity, LoadErrorKind } from '../../core/connectivity';
import { CityFinder, PHOTON_BUDGET_MS } from '../../core/city-search/city-finder';
import { CitySearch } from './city-search';
import { SEARCH_DEBOUNCE_MS, SEARCH_TIMEOUT_MS } from './city-search-state';

const KYIV: City = {
  id: 703448,
  name: 'Київ',
  admin1: 'Місто Київ',
  country: 'Україна',
  latitude: 50.45466,
  longitude: 30.5238,
  timezone: 'Europe/Kyiv',
};
const KYIV_MYKOLAIV: City = { ...KYIV, id: 707860, admin1: 'Миколаївська область' };
const KYIV_ND: City = { ...KYIV, id: 5059437, admin1: 'Північна Дакота', country: 'США' };
const NO_REGION: City = { ...KYIV, id: 1, name: 'Острів', admin1: undefined, country: undefined };

/** A city finder whose responses the test sends by hand. */
class FakeCityFinder {
  readonly requests: { query: string; response: Subject<City[]> }[] = [];

  search(query: string) {
    const response = new Subject<City[]>();
    this.requests.push({ query, response });
    return response;
  }

  get last() {
    return this.requests[this.requests.length - 1];
  }
}

/** Status 0 = offline, anything else = the service failed. The real one also probes our server. */
const fakeConnectivity: Pick<Connectivity, 'classify'> = {
  classify: (error) =>
    of<LoadErrorKind>(
      error instanceof HttpErrorResponse && error.status === 0 ? 'offline' : 'unavailable',
    ),
};

describe('CitySearch', () => {
  let fixture: ComponentFixture<CitySearch>;
  let finder: FakeCityFinder;
  let element: HTMLElement;

  beforeEach(() => {
    finder = new FakeCityFinder();
    TestBed.configureTestingModule({
      imports: [CitySearch],
      providers: [
        provideRouter([
          { path: '', children: [] },
          { path: 'city/:id', component: CitySearch },
        ]),
        { provide: CityFinder, useValue: finder },
        { provide: Connectivity, useValue: fakeConnectivity },
      ],
    });
  });

  /** Opens the app at `url`, then creates the search with fake timers for the debounce. */
  async function create(url = '/'): Promise<void> {
    await TestBed.inject(Router).navigateByUrl(url);
    vi.useFakeTimers();
    fixture = TestBed.createComponent(CitySearch);
    element = fixture.nativeElement as HTMLElement;
    await render();
  }

  /** The `q` parameter of the current URL, once the router has applied it. */
  async function queryInUrl(): Promise<string | undefined> {
    vi.useRealTimers();
    await fixture.whenStable();
    const router = TestBed.inject(Router);
    return router.parseUrl(router.url).queryParams['q'];
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const input = () => element.querySelector<HTMLInputElement>('input')!;
  const message = () => element.querySelector('#city-search-message')!.textContent!.trim();
  const items = () => Array.from(element.querySelectorAll<HTMLAnchorElement>('a[mat-list-item]'));
  const retryButton = () =>
    Array.from(element.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Спробувати ще'),
    );

  /** Title and every text line of a result row. */
  const rowText = (row: HTMLElement) =>
    Array.from(row.querySelectorAll('[matListItemTitle], [matListItemLine]'), (line) =>
      line.textContent?.trim(),
    );

  async function type(text: string): Promise<void> {
    input().value = text;
    input().dispatchEvent(new Event('input'));
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    await render();
  }

  async function respond(cities: City[]): Promise<void> {
    finder.last.response.next(cities);
    finder.last.response.complete();
    await render();
  }

  async function fail(status: number): Promise<void> {
    finder.last.response.error(new HttpErrorResponse({ status }));
    await render();
  }

  it('gives up on Photon before the search itself times out', () => {
    expect(PHOTON_BUDGET_MS).toBeLessThan(SEARCH_TIMEOUT_MS);
  });

  it('starts with a hint and a search field suited to phone keyboards', async () => {
    await create();
    expect(input().value).toBe('');
    expect(message()).toContain('Введіть назву міста українською або англійською');
    expect(input().type).toBe('search');
    expect(input().getAttribute('enterkeyhint')).toBe('search');
    expect(finder.requests).toEqual([]);
  });

  it('shows loading, then every match with region and country', async () => {
    await create();
    await type('Київ');
    expect(finder.requests.map((r) => r.query)).toEqual(['Київ']);
    expect(message()).toBe('Шукаємо «Київ»…');
    expect(element.querySelector('mat-progress-bar')).not.toBeNull();

    await respond([KYIV, KYIV_MYKOLAIV, KYIV_ND, NO_REGION]);
    expect(element.querySelector('mat-progress-bar')).toBeNull();
    expect(message()).toBe('Знайдено: 4. Оберіть своє місто.');
    expect(items().map(rowText)).toEqual([
      ['Київ', 'Місто Київ, Україна'],
      ['Київ', 'Миколаївська область, Україна'],
      ['Київ', 'Північна Дакота, США'],
      ['Острів'],
    ]);
  });

  it('adds the district of an ordinary settlement on its own line, in Ukrainian (#25)', async () => {
    await create();
    // Real Open-Meteo results for «Грушів», plus a region centre.
    const village: City = {
      ...KYIV,
      name: 'Грушів',
      admin1: 'Львівська Область',
      countryCode: 'UA',
      featureCode: 'PPL',
    };
    await type('Грушів');
    await respond([
      { ...village, id: 708008, admin2: 'Drohobytskyi Raion' },
      { ...village, id: 708006, name: 'Hrushiv', admin2: 'Yavorivskyi Raion' },
      { ...village, id: 708007, admin1: 'Київська область', admin2: 'Обухівський район' },
      { ...village, id: 702550, name: 'Львів', admin2: 'Lvivskyi Raion', featureCode: 'PPLA' },
    ]);
    expect(items().map(rowText)).toEqual([
      ['Грушів', 'Дрогобицький район', 'Львівська область, Україна'],
      ['Hrushiv', 'Яворівський район', 'Львівська область, Україна'],
      ['Грушів', 'Обухівський район', 'Київська область, Україна'],
      ['Львів', 'Львівська область, Україна'],
    ]);
  });

  it('links each result to its city page', async () => {
    await create();
    await type('Київ');
    await respond([KYIV, KYIV_ND]);
    expect(items().map((a) => a.getAttribute('href'))).toEqual(['/city/703448', '/city/5059437']);

    // The router schedules its work on real timers.
    vi.useRealTimers();
    items()[1].click();
    await render();
    expect(TestBed.inject(Router).url).toBe('/city/5059437');
  });

  it('says nothing was found for the query', async () => {
    await create();
    await type('zzzqqq');
    await respond([]);
    expect(message()).toContain('За запитом «zzzqqq» нічого не знайдено');
    expect(items()).toEqual([]);
    expect(retryButton()).toBeUndefined();
  });

  it('explains a lost connection and retries the same query', async () => {
    await create();
    await type('Київ');
    await fail(0);
    expect(message()).toBe("Немає з'єднання з інтернетом. Перевірте мережу і спробуйте ще.");

    retryButton()!.click();
    await render();
    expect(finder.requests.map((r) => r.query)).toEqual(['Київ', 'Київ']);
    expect(message()).toBe('Шукаємо «Київ»…');

    await respond([KYIV]);
    expect(retryButton()).toBeUndefined();
    expect(items()).toHaveLength(1);
  });

  it('explains that the weather service does not respond', async () => {
    await create();
    await type('Київ');
    await fail(503);
    expect(message()).toBe('Сервіс погоди не відповідає. Спробуйте ще раз трохи згодом.');
    expect(retryButton()).toBeDefined();
  });

  it('clears the field and returns to the hint', async () => {
    await create();
    await type('Київ');
    await respond([KYIV]);

    const clear = element.querySelector<HTMLButtonElement>('button[aria-label="Очистити пошук"]')!;
    clear.click();
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);
    await render();

    expect(input().value).toBe('');
    expect(document.activeElement).toBe(input());
    expect(items()).toEqual([]);
    expect(message()).toContain('Введіть назву міста');
    expect(element.querySelector('button[aria-label="Очистити пошук"]')).toBeNull();
  });

  it('keeps the searched text in the URL and drops it when cleared', async () => {
    await create();
    await type('  Київ ');
    expect(await queryInUrl()).toBe('Київ');

    vi.useFakeTimers();
    await type('');
    expect(await queryInUrl()).toBeUndefined();
  });

  it('restores the search from the URL at once, without waiting for the debounce', async () => {
    await create('/?q=%D0%9A%D0%B8%D1%97%D0%B2');
    expect(input().value).toBe('Київ');
    expect(finder.requests.map((r) => r.query)).toEqual(['Київ']);

    await respond([KYIV, KYIV_ND]);
    expect(items()).toHaveLength(2);

    // Typing the same text again does not search twice.
    await type('Київ');
    expect(finder.requests).toHaveLength(1);
  });
});
