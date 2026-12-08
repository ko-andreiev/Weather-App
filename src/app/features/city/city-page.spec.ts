import { LiveAnnouncer } from '@angular/cdk/a11y';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { CONNECTIVITY_PROBE_URL } from '../../core/connectivity';
import { Favorites } from '../../core/favorites';
import { FORECAST_API_URL, parseForecast } from '../../core/forecast-client';
import { GEOCODING_API_URL, toCity } from '../../core/geocoding-client';
import { SavedForecasts } from '../../core/saved-forecasts';
import { TemperatureUnitPreference } from '../../core/temperature-unit-preference';
import { API_TIMEOUT_MS } from '../../core/api-timeout';
import { PROBE_TIMEOUT_MS } from '../../core/connectivity';
import { jsonResponse, stubFetch } from '../../core/testing/fake-fetch';
import { MemoryStorage } from '../../core/testing/memory-storage';
import { BROWSER_STORAGE } from '../../core/versioned-list-store';
import { provideIcons } from '../../shared/icons';
import { CLOCK_TICK_MS, REFRESH_AFTER_MS } from './city-forecast';
import { CityPage } from './city-page';
import {
  HONOLULU_LOCATION,
  HONOLULU_RESPONSE,
  NOW,
  TOKYO_LOCATION,
  TOKYO_RESPONSE,
  forecastResponse,
} from './forecast.fixtures';

// Vitest runs in Node: changing `process.env.TZ` at run time changes the device time zone.
declare const process: { env: Record<string, string | undefined> };

describe('CityPage', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<CityPage>;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideIcons(),
        { provide: BROWSER_STORAGE, useValue: new MemoryStorage() },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  async function open(id: string): Promise<void> {
    fixture = TestBed.createComponent(CityPage);
    fixture.componentRef.setInput('id', id);
    await settle();
  }

  /**
   * Lets resources pick up responses, start the next request and render. Not `whenStable()`:
   * it waits for open requests, which here stay open until the test flushes them.
   */
  async function settle(): Promise<void> {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  function expectCityLookup(id: number) {
    const req = http.expectOne((r) => r.url === `${GEOCODING_API_URL}/get`);
    expect(req.request.params.get('id')).toBe(String(id));
    return req;
  }

  function expectForecast() {
    return http.expectOne((r) => r.url === FORECAST_API_URL);
  }

  /** The request to our own server that tells "no internet" from "weather service down". */
  function expectProbe() {
    return http.expectOne((r) => r.url === CONNECTIVITY_PROBE_URL);
  }

  function element(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function text(selector = ':scope'): string {
    return element().querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  function dayLabels(): string[] {
    return [...element().querySelectorAll('.day-label')].map((el) => el.textContent?.trim() ?? '');
  }

  function retryButton(): HTMLButtonElement | null {
    return [...element().querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Спробувати ще'),
    ) as HTMLButtonElement | null;
  }

  it('shows a loading state, then the city, current weather and 7 days', async () => {
    await open('1850147');
    expect(element().querySelector('[role="status"]')?.textContent).toContain(
      'Завантажуємо погоду',
    );

    expectCityLookup(1850147).flush(TOKYO_LOCATION);
    await settle();
    expect(text('.city-name')).toBe('Токіо');
    expect(text('.region')).toBe('Токіо, Японія');
    expect(element().querySelector('[role="status"]')).not.toBeNull();

    const forecast = expectForecast();
    expect(forecast.request.params.get('latitude')).toBe('35.6895');
    forecast.flush(TOKYO_RESPONSE);
    await settle();

    expect(element().querySelector('[role="status"]')).toBeNull();
    expect(text('.now-temperature')).toBe('0°');
    expect(text('.now-description')).toBe('Мінлива хмарність');
    expect(text('.current')).toContain('Відчувається як');
    expect(text('.current')).toContain('4,2 м/с');
    expect(text('.current')).toContain('77%');
    expect(element().querySelectorAll('.day')).toHaveLength(7);
  });

  it('links every forecast day to its day page by the city-local date', async () => {
    await open('1850147');
    expectCityLookup(1850147).flush(TOKYO_LOCATION);
    await settle();
    expectForecast().flush(TOKYO_RESPONSE);
    await settle();

    const links = [...element().querySelectorAll<HTMLAnchorElement>('.day a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(
      Array.from(
        { length: 7 },
        (_, i) => `/city/1850147/day/2026-12-${String(6 + i).padStart(2, '0')}`,
      ),
    );
    expect(links[1].textContent).toContain('Завтра');
    expect(links[1].textContent).toContain('7 грудня');
  });

  it('shows the temperatures in °F as soon as the unit changes, without a new request', async () => {
    await open('1850147');
    expectCityLookup(1850147).flush(TOKYO_LOCATION);
    await settle();
    expectForecast().flush(TOKYO_RESPONSE);
    await settle();
    expect(text('.now-temperature')).toBe('0°');

    TestBed.inject(TemperatureUnitPreference).set('fahrenheit');
    await settle();
    expect(text('.now-temperature')).toBe('31°');
    expect(text('.current')).toContain('26°');
    expect(text('.day-max')).toBe('51°');
    expect(text('.day-min')).toBe('27°');
  });

  it('shows the district of an ordinary settlement under the name, in Ukrainian (#25)', async () => {
    await open('708008');
    expectCityLookup(708008).flush({
      id: 708008,
      name: 'Грушів',
      latitude: 49.39,
      longitude: 23.6,
      timezone: 'Europe/Kyiv',
      country: 'Україна',
      country_code: 'UA',
      admin1: 'Львівська Область',
      admin2: 'Drohobytskyi Raion',
      feature_code: 'PPL',
    });
    await settle();

    expect(text('.city-name')).toBe('Грушів');
    expect(text('.region')).toBe('Дрогобицький район, Львівська область, Україна');
    expectForecast();
  });

  it('gives a favorite stored without a feature code the code of the city it loads', async () => {
    const favorites = TestBed.inject(Favorites);
    const lviv = toCity({
      id: 702550,
      name: 'Львів',
      latitude: 49.84,
      longitude: 24.02,
      timezone: 'Europe/Kyiv',
      country: 'Україна',
      country_code: 'UA',
      admin1: 'Львівська Область',
      admin2: 'Lvivskyi Raion',
    });
    favorites.add(lviv);

    await open('702550');
    expectCityLookup(702550).flush({
      id: 702550,
      name: 'Львів',
      latitude: 49.84,
      longitude: 24.02,
      timezone: 'Europe/Kyiv',
      country: 'Україна',
      country_code: 'UA',
      admin1: 'Львівська Область',
      admin2: 'Lvivskyi Raion',
      feature_code: 'PPLA',
    });
    await settle();

    expect(text('.region')).toBe('Львівська область, Україна');
    expect(favorites.list()).toEqual([{ ...lviv, featureCode: 'PPLA' }]);
    expectForecast();
  });

  it("uses Tokyo's own date and time, not the device's (already 6 December there)", async () => {
    await open('1850147');
    expectCityLookup(1850147).flush(TOKYO_LOCATION);
    await settle();
    expectForecast().flush(TOKYO_RESPONSE);
    await settle();

    expect(text('.reading-time')).toBe('00:30');
    expect(dayLabels().slice(0, 3)).toEqual(['Сьогодні', 'Завтра', 'Вівторок']);
    expect(text('.day-date')).toBe('6 грудня');
  });

  it("uses Honolulu's own date and time, not the device's (still 5 December there)", async () => {
    await open('5856195');
    expectCityLookup(5856195).flush(HONOLULU_LOCATION);
    await settle();
    expectForecast().flush(HONOLULU_RESPONSE);
    await settle();

    expect(text('.reading-time')).toBe('05:30');
    expect(dayLabels().slice(0, 3)).toEqual(['Сьогодні', 'Завтра', 'Понеділок']);
    expect(text('.day-date')).toBe('5 грудня');
  });

  it('puts the city name in the page title', async () => {
    await open('1850147');
    expect(TestBed.inject(Title).getTitle()).toBe('Погода');
    expectCityLookup(1850147).flush(TOKYO_LOCATION);
    await settle();
    expect(TestBed.inject(Title).getTitle()).toBe('Токіо — Погода');
    expectForecast().flush(TOKYO_RESPONSE);
    await settle();
    expect(TestBed.inject(Title).getTitle()).toBe('Токіо — Погода');
  });

  it('says the city is not found for an unknown id and links back to search', async () => {
    await open('1');
    expectCityLookup(1).flush(
      { error: true, reason: 'Location ID not found.' },
      { status: 400, statusText: 'Bad Request' },
    );
    await settle();

    expect(text('[role="alert"]')).toContain('Місто не знайдено');
    const links = [...element().querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(links).toContain('/');
    expect(TestBed.inject(Title).getTitle()).toBe('Місто не знайдено — Погода');
    http.expectNone((r) => r.url === FORECAST_API_URL);
  });

  it('says the city is not found for a non-numeric id without a request', async () => {
    await open('abc');
    await settle();
    expect(text('[role="alert"]')).toContain('Місто не знайдено');
  });

  it('reports no connection when the city lookup fails, and retries the lookup', async () => {
    await open('1850147');
    expectCityLookup(1850147).error(new ProgressEvent('error'));
    await settle();
    expectProbe().error(new ProgressEvent('error'));
    await settle();

    expect(text('[role="alert"]')).toContain("Немає з'єднання з інтернетом");
    retryButton()?.click();
    await settle();
    expect(element().querySelector('[role="alert"]')).toBeNull();
    expect(text('.loading')).toContain('Завантажуємо погоду');

    expectCityLookup(1850147).flush(TOKYO_LOCATION);
    await settle();
    expectForecast().flush(TOKYO_RESPONSE);
    await settle();
    expect(element().querySelector('[role="alert"]')).toBeNull();
    expect(element().querySelectorAll('.day')).toHaveLength(7);
  });

  it('reports a failing weather service, and retries only the forecast', async () => {
    await open('1850147');
    expectCityLookup(1850147).flush(TOKYO_LOCATION);
    await settle();
    expectForecast().flush(null, { status: 503, statusText: 'Service Unavailable' });
    await settle();

    expect(text('[role="alert"]')).toContain('Сервіс погоди не відповідає');
    expect(text('.city-name')).toBe('Токіо');
    retryButton()?.click();
    await settle();

    http.expectNone((r) => r.url.startsWith(GEOCODING_API_URL));
    expectForecast().flush(TOKYO_RESPONSE);
    await settle();
    expect(element().querySelector('[role="alert"]')).toBeNull();
    expect(element().querySelectorAll('.day')).toHaveLength(7);
  });

  it('reports no connection when neither the forecast nor our own server can be reached', async () => {
    await open('1850147');
    expectCityLookup(1850147).flush(TOKYO_LOCATION);
    await settle();
    expectForecast().error(new ProgressEvent('error'));
    await settle();
    expect(element().querySelector('[role="status"]')).not.toBeNull();
    expectProbe().error(new ProgressEvent('error'));
    await settle();

    expect(text('[role="alert"]')).toContain("Немає з'єднання з інтернетом");
    expect(retryButton()).not.toBeNull();
  });

  it('blames the weather service when only Open-Meteo cannot be reached', async () => {
    await open('1850147');
    expectCityLookup(1850147).flush(TOKYO_LOCATION);
    await settle();
    expectForecast().error(new ProgressEvent('error'));
    await settle();
    expectProbe().flush('');
    await settle();

    expect(text('[role="alert"]')).toContain('Сервіс погоди не відповідає');
    expect(text('[role="alert"]')).not.toContain("Немає з'єднання");
    retryButton()?.click();
    await settle();
    expectForecast().flush(TOKYO_RESPONSE);
    await settle();
    expect(element().querySelectorAll('.day')).toHaveLength(7);
  });

  it('reports no connection without a probe when the browser is offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    await open('1850147');
    expectCityLookup(1850147).error(new ProgressEvent('error'));
    await settle();

    expect(text('[role="alert"]')).toContain("Немає з'єднання з інтернетом");
  });

  it('reports a failing weather service when the city lookup answers 500', async () => {
    await open('1850147');
    expectCityLookup(1850147).flush(null, { status: 500, statusText: 'Server Error' });
    await settle();
    expect(text('[role="alert"]')).toContain('Сервіс погоди не відповідає');
  });

  describe('favorites star', () => {
    function star(): HTMLButtonElement | null {
      return element().querySelector('.place button.favorite');
    }

    /** The SVG icon name the star shows; the svg itself must be there, never ligature text. */
    function starIcon(): string | null {
      const icon = star()?.querySelector('mat-icon');
      expect(icon?.querySelector('svg')).not.toBeNull();
      expect(icon?.textContent).toBe('');
      return icon?.getAttribute('data-mat-icon-name') ?? null;
    }

    async function openTokyo(): Promise<void> {
      await open('1850147');
      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();
      expectForecast().flush(TOKYO_RESPONSE);
      await settle();
    }

    it('adds the city to favorites and removes it again', async () => {
      await openTokyo();
      const favorites = TestBed.inject(Favorites);
      expect(star()?.getAttribute('aria-label')).toBe('Додати в обрані');
      expect(star()?.classList).not.toContain('favorite-on');
      expect(starIcon()).toBe('star');

      star()?.click();
      await settle();
      expect(favorites.list()).toEqual([toCity(TOKYO_LOCATION)]);
      expect(star()?.getAttribute('aria-label')).toBe('Прибрати з обраних');
      expect(star()?.classList).toContain('favorite-on');
      expect(starIcon()).toBe('star_filled');

      star()?.click();
      await settle();
      expect(favorites.list()).toEqual([]);
      expect(star()?.getAttribute('aria-label')).toBe('Додати в обрані');
      expect(starIcon()).toBe('star');
    });

    it('shows a city that is already a favorite as one', async () => {
      TestBed.inject(Favorites).add(toCity(TOKYO_LOCATION));
      await openTokyo();
      expect(star()?.getAttribute('aria-label')).toBe('Прибрати з обраних');
    });

    it('can be used before the forecast loads, and is hidden until the city is known', async () => {
      await open('1850147');
      expect(star()).toBeNull();
      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();
      star()?.click();
      await settle();
      expect(TestBed.inject(Favorites).has(1850147)).toBe(true);
      expectForecast().flush(TOKYO_RESPONSE);
      await settle();
    });
  });

  describe('offline: the forecast saved on an earlier visit', () => {
    const TOKYO = toCity(TOKYO_LOCATION);

    function save(response = TOKYO_RESPONSE): void {
      TestBed.inject(SavedForecasts).save(TOKYO, parseForecast(response), NOW - 3_600_000);
    }

    function goOffline(): void {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    }

    it('saves every forecast that loads, with its city', async () => {
      await open('1850147');
      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();
      expectForecast().flush(TOKYO_RESPONSE);
      await settle();

      expect(TestBed.inject(SavedForecasts).get(1850147)).toEqual({
        city: TOKYO,
        forecast: parseForecast(TOKYO_RESPONSE),
        savedAt: NOW,
      });
    });

    it('shows the saved forecast right away while loading, then replaces it with fresh data', async () => {
      save();
      await open('1850147');

      expect(element().querySelector('.loading')).toBeNull();
      expect(text('.city-name')).toBe('Токіо');
      expect(text('.now-temperature')).toBe('0°');
      expect(text('.updating')).toBe('Оновлюємо прогноз… Показано дані на 00:30.');
      expect(element().querySelector('.updating')?.getAttribute('role')).toBe('status');

      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();
      expect(text('.updating')).toContain('Оновлюємо прогноз');

      expectForecast().flush({
        ...TOKYO_RESPONSE,
        current: { ...TOKYO_RESPONSE.current, time: '2026-12-06T00:45', temperature_2m: 5.2 },
      });
      await settle();
      expect(element().querySelector('.updating')).toBeNull();
      expect(element().querySelector('.stale')).toBeNull();
      expect(text('.now-temperature')).toBe('5°');
      expect(text('.reading-time')).toBe('00:45');
    });

    it('does not show «Оновлюємо» for a city without a saved forecast', async () => {
      await open('1850147');
      expect(element().querySelector('.updating')).toBeNull();
      expect(text('.loading')).toContain('Завантажуємо погоду');
      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();
      expectForecast().flush(TOKYO_RESPONSE);
      await settle();
    });

    it('shows the saved city and forecast when the city lookup fails offline', async () => {
      save();
      goOffline();
      await open('1850147');
      expectCityLookup(1850147).error(new ProgressEvent('error'));
      await settle();

      expect(text('.city-name')).toBe('Токіо');
      expect(text('.region')).toBe('Токіо, Японія');
      expect(text('.stale-text')).toBe(
        "Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 00:30.",
      );
      expect(element().querySelectorAll('.day')).toHaveLength(7);
      expect(element().querySelector('.message')).toBeNull();
      expect(element().querySelector('.updating')).toBeNull();
      expect(retryButton()).not.toBeNull();
      expect(TestBed.inject(Title).getTitle()).toBe('Токіо — Погода');
      http.expectNone((r) => r.url === FORECAST_API_URL);
    });

    it('opened offline: shows the saved copy as not fresh at once, without a forecast request (#27)', async () => {
      save();
      goOffline();
      await open('1850147');
      // The city lookup may still be answered, from the browser's HTTP cache.
      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();

      http.expectNone((r) => r.url === FORECAST_API_URL);
      expect(text('.stale-text')).toBe(
        "Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 00:30.",
      );
      expect(element().querySelector('.updating')).toBeNull();
      expect(text('.now-temperature')).toBe('0°');

      const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');
      retryButton()?.click();
      await settle();
      http.expectNone((r) => r.url === FORECAST_API_URL);
      expect(announce).toHaveBeenCalledWith("Досі немає з'єднання з інтернетом");

      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
      window.dispatchEvent(new Event('online'));
      await settle();
      expectForecast().flush({
        ...TOKYO_RESPONSE,
        current: { ...TOKYO_RESPONSE.current, time: '2026-12-06T00:45', temperature_2m: 5.2 },
      });
      await settle();
      expect(element().querySelector('.stale')).toBeNull();
      expect(text('.reading-time')).toBe('00:45');
    });

    it('opened offline without a saved copy: says there is no internet at once', async () => {
      goOffline();
      await open('1850147');

      expect(text('[role="alert"]')).toContain("Немає з'єднання з інтернетом");
      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();
      expect(text('[role="alert"]')).toContain("Немає з'єднання з інтернетом");
      http.expectNone((r) => r.url === FORECAST_API_URL);
    });

    it('shows the saved forecast when the weather service fails, and fresh data after a retry', async () => {
      save();
      await open('1850147');
      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();
      expectForecast().flush(null, { status: 500, statusText: 'Server Error' });
      await settle();

      expect(text('.stale-text')).toBe(
        'Не вдалося оновити: сервіс погоди не відповідає. Показано дані на 00:30.',
      );
      expect(text('.now-temperature')).toBe('0°');

      retryButton()?.click();
      await settle();
      expectForecast().flush({
        ...TOKYO_RESPONSE,
        current: { ...TOKYO_RESPONSE.current, time: '2026-12-06T00:45', temperature_2m: 5.2 },
      });
      await settle();

      expect(element().querySelector('.stale')).toBeNull();
      expect(text('.now-temperature')).toBe('5°');
      expect(text('.reading-time')).toBe('00:45');
      expect(TestBed.inject(SavedForecasts).get(1850147)?.forecast.current.temperature).toBe(5.2);
    });

    it('keeps the saved forecast on screen while a retry runs, then shows fresh data', async () => {
      save();
      goOffline();
      await open('1850147');
      expectCityLookup(1850147).error(new ProgressEvent('error'));
      await settle();

      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
      retryButton()?.click();
      await settle();
      const lookup = expectCityLookup(1850147);
      expect(element().querySelector('.loading')).toBeNull();
      expect(text('.updating')).toContain('Оновлюємо прогноз');
      expect(element().querySelectorAll('.day')).toHaveLength(7);

      lookup.flush(TOKYO_LOCATION);
      await settle();
      expectForecast().flush({
        ...TOKYO_RESPONSE,
        current: { ...TOKYO_RESPONSE.current, temperature_2m: 5.2 },
      });
      await settle();
      expect(element().querySelector('.stale')).toBeNull();
      expect(text('.now-temperature')).toBe('5°');
    });

    it('shows the plain error when this city has no saved forecast', async () => {
      TestBed.inject(SavedForecasts).save(
        toCity(HONOLULU_LOCATION),
        parseForecast(HONOLULU_RESPONSE),
        NOW,
      );
      goOffline();
      await open('1850147');
      expectCityLookup(1850147).error(new ProgressEvent('error'));
      await settle();

      expect(text('.message')).toContain("Немає з'єднання з інтернетом");
      expect(element().querySelector('.stale')).toBeNull();
      expect(element().querySelector('.city-name')).toBeNull();
    });

    it('does not use a saved forecast whose days are all past', async () => {
      // Read on 20 November: all 7 days end before the city's today (6 December).
      const old = forecastResponse('Asia/Tokyo', 32_400, '2026-11-20T12:00', 1);
      save({
        ...old,
        daily: { ...old.daily, time: old.daily.time.map((date) => date.replace('-12-', '-11-')) },
      });
      goOffline();
      await open('1850147');
      expectCityLookup(1850147).error(new ProgressEvent('error'));
      await settle();

      expect(text('.message')).toContain("Немає з'єднання з інтернетом");
    });

    it('still says the city is not found when the lookup answers so', async () => {
      save();
      await open('1850147');
      expectCityLookup(1850147).flush(null, { status: 400, statusText: 'Bad Request' });
      await settle();
      expect(text('[role="alert"]')).toContain('Місто не знайдено');
    });

    it("dates a copy from an earlier day by the city's calendar, not the device's", async () => {
      // Read at 23:50 on 5 December in Tokyo; now it is 00:30 on 6 December there, but still
      // 07:30 on 5 December on a device in Los Angeles.
      save(forecastResponse('Asia/Tokyo', 32_400, '2026-12-05T23:50', 5));
      const deviceTimeZone = process.env['TZ'];
      process.env['TZ'] = 'America/Los_Angeles';
      try {
        goOffline();
        await open('1850147');
        expectCityLookup(1850147).error(new ProgressEvent('error'));
        await settle();

        expect(text('.stale-text')).toBe(
          "Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 5 грудня, 23:50.",
        );
        expect(dayLabels()[0]).toBe('Сьогодні');
        expect(text('.day-date')).toBe('6 грудня');
        expect(element().querySelectorAll('.day')).toHaveLength(6);
      } finally {
        process.env['TZ'] = deviceTimeZone;
      }
    });

    it("gives only the time for a copy from the city's today, even if the device date differs", async () => {
      // 00:10 on 6 December in Tokyo is 5 December on a device in Los Angeles.
      save(forecastResponse('Asia/Tokyo', 32_400, '2026-12-06T00:10', 6));
      const deviceTimeZone = process.env['TZ'];
      process.env['TZ'] = 'America/Los_Angeles';
      try {
        goOffline();
        await open('1850147');
        expectCityLookup(1850147).error(new ProgressEvent('error'));
        await settle();
        expect(text('.stale-text')).toContain('Показано дані на 00:10.');
      } finally {
        process.env['TZ'] = deviceTimeZone;
      }
    });
  });

  describe('keeping itself fresh without a page reload', () => {
    const MINUTE = CLOCK_TICK_MS;

    beforeEach(() => {
      // Also fake intervals, so the page clock can be moved forward.
      vi.useRealTimers();
      vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
      vi.setSystemTime(NOW);
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    });

    async function openTokyo(): Promise<void> {
      await open('1850147');
      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();
      expectForecast().flush(TOKYO_RESPONSE);
      await settle();
    }

    async function advance(ms: number): Promise<void> {
      vi.advanceTimersByTime(ms);
      await settle();
    }

    it("moves «Сьогодні» to the next day at the city's midnight", async () => {
      // 23:59:30 on 6 December in Tokyo.
      vi.setSystemTime(Date.UTC(2026, 11, 6, 14, 59, 30));
      await openTokyo();
      expect(dayLabels()[0]).toBe('Сьогодні');
      expect(text('.day-date')).toBe('6 грудня');

      await advance(MINUTE);
      expect(dayLabels().slice(0, 2)).toEqual(['Сьогодні', 'Завтра']);
      expect(text('.day-date')).toBe('7 грудня');
      expect(element().querySelectorAll('.day')).toHaveLength(6);
    });

    it('reloads the forecast every 15 minutes, keeping the old one on screen meanwhile', async () => {
      await openTokyo();
      await advance(REFRESH_AFTER_MS - MINUTE);
      http.expectNone((r) => r.url === FORECAST_API_URL);

      await advance(MINUTE);
      const refresh = expectForecast();
      expect(element().querySelector('[role="status"]')).toBeNull();
      expect(element().querySelectorAll('.day')).toHaveLength(7);

      refresh.flush({
        ...TOKYO_RESPONSE,
        current: { ...TOKYO_RESPONSE.current, time: '2026-12-06T00:45', temperature_2m: 5.2 },
      });
      await settle();
      expect(text('.now-temperature')).toBe('5°');
      expect(text('.reading-time')).toBe('00:45');
      http.expectNone((r) => r.url.startsWith(GEOCODING_API_URL));
    });

    it('keeps the last forecast and says it is not updated when a refresh fails', async () => {
      await openTokyo();
      await advance(REFRESH_AFTER_MS);
      expectForecast().flush(null, { status: 503, statusText: 'Service Unavailable' });
      await settle();

      expect(text('.stale-text')).toBe(
        'Не вдалося оновити: сервіс погоди не відповідає. Показано дані на 00:30.',
      );
      expect(element().querySelectorAll('.day')).toHaveLength(7);
      expect(element().querySelector('.message')).toBeNull();

      (element().querySelector('.stale button') as HTMLButtonElement).click();
      await settle();
      expectForecast().flush(TOKYO_RESPONSE);
      await settle();
      expect(element().querySelector('.stale')).toBeNull();
    });

    it('says the data is not updated without internet, and retries when back online', async () => {
      await openTokyo();
      await advance(REFRESH_AFTER_MS);
      expectForecast().error(new ProgressEvent('error'));
      await settle();
      expectProbe().error(new ProgressEvent('error'));
      await settle();
      expect(text('.stale')).toContain("Не вдалося оновити: немає з'єднання з інтернетом");

      window.dispatchEvent(new Event('online'));
      await settle();
      expectForecast().flush(TOKYO_RESPONSE);
      await settle();
      expect(element().querySelector('.stale')).toBeNull();
    });

    it('says at once that the data is not updated when the browser goes offline', async () => {
      await openTokyo();
      const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      window.dispatchEvent(new Event('offline'));
      await settle();

      expect(text('.stale-text')).toBe(
        "Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 00:30.",
      );
      expect(element().querySelectorAll('.day')).toHaveLength(7);
      await advance(REFRESH_AFTER_MS * 2);
      http.expectNone((r) => r.url === FORECAST_API_URL);

      onLine.mockReturnValue(true);
      window.dispatchEvent(new Event('online'));
      await settle();
      expectForecast().flush(TOKYO_RESPONSE);
      await settle();
      expect(element().querySelector('.stale')).toBeNull();
    });

    it('does not refresh a hidden tab, and catches up when it becomes visible', async () => {
      const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
      await openTokyo();
      await advance(REFRESH_AFTER_MS * 2);
      http.expectNone((r) => r.url === FORECAST_API_URL);

      visibility.mockReturnValue('visible');
      document.dispatchEvent(new Event('visibilitychange'));
      await settle();
      expectForecast().flush(TOKYO_RESPONSE);
      await settle();
    });

    it('retries a failed first load when back online', async () => {
      await open('1850147');
      expectCityLookup(1850147).error(new ProgressEvent('error'));
      await settle();
      expectProbe().error(new ProgressEvent('error'));
      await settle();
      expect(text('[role="alert"]')).toContain("Немає з'єднання з інтернетом");

      window.dispatchEvent(new Event('online'));
      await settle();
      expectCityLookup(1850147).flush(TOKYO_LOCATION);
      await settle();
      expectForecast().flush(TOKYO_RESPONSE);
      await settle();
      expect(element().querySelectorAll('.day')).toHaveLength(7);
    });
  });
});

/**
 * A weak or captive network: requests neither answer nor fail. The real fetch backend runs
 * against a stubbed `fetch`, with fake time, so the request timeouts really fire.
 */
describe('CityPage on a network that never answers', () => {
  let fixture: ComponentFixture<CityPage>;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withFetch()),
        provideRouter([]),
        { provide: BROWSER_STORAGE, useValue: new MemoryStorage() },
      ],
    });
  });

  afterEach(() => {
    fixture?.destroy();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  /** Geocoding answers, the forecast and our own server hang. */
  async function openTokyoWithForecastHanging(): Promise<void> {
    stubFetch((url) => (url.startsWith(GEOCODING_API_URL) ? jsonResponse(TOKYO_LOCATION) : 'hang'));
    fixture = TestBed.createComponent(CityPage);
    fixture.componentRef.setInput('id', '1850147');
    await advance(0);
  }

  async function advance(ms: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(ms);
    TestBed.tick();
  }

  function text(selector: string): string {
    const element = fixture.nativeElement as HTMLElement;
    return element.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  it('shows the saved forecast at once, then says there is no internet', async () => {
    TestBed.inject(SavedForecasts).save(
      toCity(TOKYO_LOCATION),
      parseForecast(TOKYO_RESPONSE),
      NOW - 3_600_000,
    );
    await openTokyoWithForecastHanging();
    expect(text('.now-temperature')).toBe('0°');
    expect(text('.updating')).toContain('Оновлюємо прогноз');

    await advance(API_TIMEOUT_MS);
    await advance(PROBE_TIMEOUT_MS);
    expect(text('.updating')).toBe('');
    expect(text('.stale-text')).toBe(
      "Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 00:30.",
    );
  });

  it('shows the no-internet message instead of loading forever when nothing is saved', async () => {
    await openTokyoWithForecastHanging();
    await advance(API_TIMEOUT_MS);
    await advance(PROBE_TIMEOUT_MS);

    expect(text('.loading')).toBe('');
    expect(text('.message')).toContain("Немає з'єднання з інтернетом");
    expect(text('.message')).toContain('Спробувати ще');
  });
});
