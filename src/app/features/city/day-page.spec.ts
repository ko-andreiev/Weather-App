import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { FORECAST_API_URL, parseForecast } from '../../core/forecast-client';
import { GEOCODING_API_URL, toCity } from '../../core/geocoding-client';
import { SavedForecasts } from '../../core/saved-forecasts';
import { TemperatureUnitPreference } from '../../core/temperature-unit-preference';
import { MemoryStorage } from '../../core/testing/memory-storage';
import { BROWSER_STORAGE } from '../../core/versioned-list-store';
import { provideIcons } from '../../shared/icons';
import { DayPage } from './day-page';
import {
  HONOLULU_LOCATION,
  HONOLULU_RESPONSE,
  NOW,
  TOKYO_LOCATION,
  TOKYO_RESPONSE,
} from './forecast.fixtures';

// NOW is 00:30 on 6 December in Tokyo (forecast 6–12 December), 05:30 on 5 December in Honolulu.
describe('DayPage', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<DayPage>;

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

  async function open(id: string, date: string): Promise<void> {
    fixture = TestBed.createComponent(DayPage);
    fixture.componentRef.setInput('id', id);
    fixture.componentRef.setInput('date', date);
    await settle();
  }

  async function settle(): Promise<void> {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve));
    TestBed.tick();
  }

  async function load(location = TOKYO_LOCATION, response = TOKYO_RESPONSE): Promise<void> {
    http.expectOne((r) => r.url === `${GEOCODING_API_URL}/get`).flush(location);
    await settle();
    http.expectOne((r) => r.url === FORECAST_API_URL).flush(response);
    await settle();
  }

  function element(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function text(selector = ':scope'): string {
    return element().querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  }

  function texts(selector: string): string[] {
    return [...element().querySelectorAll(selector)].map(
      (el) => el.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    );
  }

  function link(name: string): HTMLAnchorElement | undefined {
    return [...element().querySelectorAll('a')].find((a) => a.textContent?.includes(name));
  }

  it('shows the city, the day, its summary and its hours', async () => {
    await open('1850147', '2026-12-07');
    expect(text('.loading')).toContain('Завантажуємо погоду');
    await load();

    expect(text('.city-name')).toBe('Токіо');
    expect(text('.region')).toBe('Токіо, Японія');
    expect(text('.day-title')).toBe('Завтра, 7 грудня');
    expect(text('.summary-description')).toBe('Невеликий дощ');
    expect(text('.summary-max')).toBe('11°');
    expect(text('.summary-min')).toBe('-2°');
    expect(text('.summary-precipitation')).toBe('1,4 мм ймовірність 10%');
    expect(text('.summary-wind')).toBe('до 6,3 м/с найбільша швидкість');
    expect(text('.summary-sunrise')).toBe('07:01');
    expect(text('.summary-sunset')).toBe('16:31');

    expect(texts('.hour-time')).toHaveLength(24);
    const ninth = element().querySelectorAll('.hour')[9];
    expect(
      ['.hour-time', '.hour-description', '.hour-chance', '.hour-wind', '.hour-temperature'].map(
        (selector) => ninth.querySelector(selector)?.textContent?.trim(),
      ),
    ).toEqual(['09:00', 'Ясно', 'Опади 36%', 'Вітер 1,9 м/с', '2°']);
    const last = element().querySelectorAll('.hour')[23];
    expect(last.querySelector('.hour-time')?.textContent?.trim()).toBe('23:00');
    expect(last.querySelector('.hour-chance')).toBeNull();
    expect(TestBed.inject(Title).getTitle()).toBe('Токіо, 7 грудня — Погода');
  });

  it('links back to the city page', async () => {
    await open('1850147', '2026-12-07');
    await load();
    expect(link('До прогнозу на 7 днів')?.getAttribute('href')).toBe('/city/1850147');
  });

  it("starts the city's today at its current hour", async () => {
    await open('5856195', '2026-12-05');
    await load(HONOLULU_LOCATION, HONOLULU_RESPONSE);
    expect(text('.day-title')).toBe('Сьогодні, 5 грудня');
    const times = texts('.hour-time');
    expect(times[0]).toBe('05:00');
    expect(times).toHaveLength(19);
  });

  it('follows the °C / °F switch without a new request', async () => {
    await open('1850147', '2026-12-07');
    await load();
    TestBed.inject(TemperatureUnitPreference).set('fahrenheit');
    await settle();
    expect(text('.summary-max')).toBe('53°');
    expect(text('.summary-min')).toBe('29°');
    expect(texts('.hour-temperature')[0]).toBe('34°');
  });

  it.each([
    ['a day outside the forecast', '2026-12-20'],
    ['a day before the city today', '2026-12-05'],
    ['a malformed date', 'next-monday'],
  ])('says %s is not in the forecast and links back to the city', async (_, date) => {
    await open('1850147', date);
    await load();
    expect(text('[role="alert"]')).toContain('Цього дня немає в прогнозі');
    expect(element().querySelector('.summary')).toBeNull();
    expect(link('До прогнозу на 7 днів')?.getAttribute('href')).toBe('/city/1850147');
    const links = [...element().querySelectorAll('a')].filter((a) =>
      a.textContent?.includes('До прогнозу на 7 днів'),
    );
    expect(links.every((a) => a.getAttribute('href') === '/city/1850147')).toBe(true);
    expect(TestBed.inject(Title).getTitle()).toBe('Токіо — Погода');
  });

  it('says the city is not found for an unknown id', async () => {
    await open('999999999', '2026-12-07');
    http
      .expectOne((r) => r.url === `${GEOCODING_API_URL}/get`)
      .flush(null, {
        status: 400,
        statusText: 'Bad Request',
      });
    await settle();
    expect(text('[role="alert"]')).toContain('Місто не знайдено');
    expect(link('Шукати місто')?.getAttribute('href')).toBe('/');
    expect(TestBed.inject(Title).getTitle()).toBe('Місто не знайдено — Погода');
  });

  it('says the city is not found for a non-numeric id without a request', async () => {
    await open('kyiv', '2026-12-07');
    expect(text('[role="alert"]')).toContain('Місто не знайдено');
  });

  describe('offline', () => {
    function save(): void {
      TestBed.inject(SavedForecasts).save(
        toCity(TOKYO_LOCATION),
        parseForecast(TOKYO_RESPONSE),
        NOW - 3_600_000,
      );
    }

    it('opens from the saved copy with «дані на» and no forecast request', async () => {
      save();
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      await open('1850147', '2026-12-08');
      http.expectOne((r) => r.url === `${GEOCODING_API_URL}/get`).error(new ProgressEvent('error'));
      await settle();

      expect(text('.city-name')).toBe('Токіо');
      expect(text('.day-title')).toBe('Вівторок, 8 грудня');
      expect(text('.stale-text')).toBe(
        "Не вдалося оновити: немає з'єднання з інтернетом. Показано дані на 00:30.",
      );
      expect(texts('.hour-time')).toHaveLength(24);
      http.expectNone((r) => r.url === FORECAST_API_URL);
    });

    it('shows the saved copy while loading, then fresh data', async () => {
      save();
      await open('1850147', '2026-12-07');
      expect(text('.updating')).toBe('Оновлюємо прогноз… Показано дані на 00:30.');
      expect(text('.summary-max')).toBe('11°');

      await load(TOKYO_LOCATION, {
        ...TOKYO_RESPONSE,
        daily: { ...TOKYO_RESPONSE.daily, temperature_2m_max: [20, 21, 22, 23, 24, 25, 26] },
      });
      expect(element().querySelector('.updating')).toBeNull();
      expect(text('.summary-max')).toBe('21°');
    });

    it('says there is no internet when nothing is saved', async () => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      await open('1850147', '2026-12-07');
      expect(text('[role="alert"]')).toContain("Немає з'єднання з інтернетом");
      http.expectOne((r) => r.url === `${GEOCODING_API_URL}/get`).flush(TOKYO_LOCATION);
      await settle();
      http.expectNone((r) => r.url === FORECAST_API_URL);
    });
  });
});
