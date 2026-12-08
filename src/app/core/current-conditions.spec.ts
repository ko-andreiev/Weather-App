import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { City } from './city.model';
import { Conditions, cityConditions, parseConditions } from './current-conditions';
import { FORECAST_API_URL } from './forecast-client';
import { Forecast } from './forecast.model';
import { SavedForecasts } from './saved-forecasts';
import { MemoryStorage } from './testing/memory-storage';
import { BROWSER_STORAGE } from './versioned-list-store';

const KYIV: City = {
  id: 703448,
  name: 'Київ',
  admin1: 'Місто Київ',
  country: 'Україна',
  latitude: 50.45466,
  longitude: 30.5238,
  timezone: 'Europe/Kyiv',
};
const TOKYO: City = {
  id: 1850147,
  name: 'Токіо',
  admin1: 'Токіо',
  country: 'Японія',
  latitude: 35.6895,
  longitude: 139.69171,
  timezone: 'Asia/Tokyo',
};

const KYIV_ITEM = {
  current: { temperature_2m: 1.4, apparent_temperature: -2.6, weather_code: 3, is_day: 0 },
};
const TOKYO_ITEM = {
  current: { temperature_2m: 13.2, apparent_temperature: 12, weather_code: 0, is_day: 1 },
};
const KYIV_NOW: Conditions = {
  temperature: 1.4,
  apparentTemperature: -2.6,
  weatherCode: 3,
  isDay: false,
};
const TOKYO_NOW: Conditions = {
  temperature: 13.2,
  apparentTemperature: 12,
  weatherCode: 0,
  isDay: true,
};

const KYIV_SAVED: Forecast = {
  timezone: 'Europe/Kyiv',
  utcOffsetSeconds: 7200,
  current: {
    time: '2026-12-05T14:30',
    temperature: -1,
    apparentTemperature: -5,
    weatherCode: 71,
    windSpeed: 3,
    windDirection: 90,
    relativeHumidity: 80,
    isDay: true,
  },
  daily: [
    {
      date: '2026-12-05',
      weatherCode: 71,
      temperatureMin: -4,
      temperatureMax: 0,
      precipitationSum: 1,
      precipitationProbabilityMax: 60,
      windSpeedMax: 6,
      sunrise: '2026-12-05T07:41',
      sunset: '2026-12-05T15:54',
      daylightDuration: 29_580,
    },
  ],
  hourly: [],
};

describe('parseConditions', () => {
  it('reads one place (an object) and several places (an array) in request order', () => {
    expect(parseConditions(KYIV_ITEM)).toEqual([KYIV_NOW]);
    expect(parseConditions([KYIV_ITEM, TOKYO_ITEM])).toEqual([KYIV_NOW, TOKYO_NOW]);
  });

  it('throws on a response without the current weather', () => {
    expect(() => parseConditions([KYIV_ITEM, { reason: 'nope' }])).toThrow(TypeError);
  });
});

describe('cityConditions', () => {
  let http: HttpTestingController;
  let online: boolean;

  beforeEach(() => {
    online = true;
    vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: BROWSER_STORAGE, useValue: new MemoryStorage() },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  function create(cities: () => readonly City[]) {
    return TestBed.runInInjectionContext(() => cityConditions(cities));
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('asks for all cities in one request and maps the answer by city id', async () => {
    const conditions = create(() => [KYIV, TOKYO]);
    TestBed.tick();

    const req = http.expectOne((r) => r.url === FORECAST_API_URL);
    const params = req.request.params;
    expect(params.get('latitude')).toBe('50.45466,35.6895');
    expect(params.get('longitude')).toBe('30.5238,139.69171');
    expect(params.get('timezone')).toBe('auto');
    expect(params.get('current')?.split(',')).toEqual([
      'temperature_2m',
      'apparent_temperature',
      'weather_code',
      'is_day',
    ]);
    req.flush([KYIV_ITEM, TOKYO_ITEM]);
    await settle();

    expect(conditions().get(KYIV.id)).toEqual(KYIV_NOW);
    expect(conditions().get(TOKYO.id)).toEqual(TOKYO_NOW);
  });

  it('sends nothing for an empty list', () => {
    const conditions = create(() => []);
    TestBed.tick();
    http.expectNone(() => true);
    expect(conditions().size).toBe(0);
  });

  it('asks again only when the set of cities changes, keeping the last values meanwhile', async () => {
    const cities = signal<readonly City[]>([KYIV]);
    const conditions = create(cities);
    TestBed.tick();
    http.expectOne(() => true).flush(KYIV_ITEM);
    await settle();
    expect(conditions().get(KYIV.id)).toEqual(KYIV_NOW);

    cities.set([{ ...KYIV }]);
    TestBed.tick();
    http.expectNone(() => true);

    cities.set([KYIV, TOKYO]);
    TestBed.tick();
    const req = http.expectOne(() => true);
    expect(conditions().get(KYIV.id)).toEqual(KYIV_NOW);
    req.flush([KYIV_ITEM, TOKYO_ITEM]);
    await settle();
    expect(conditions().get(TOKYO.id)).toEqual(TOKYO_NOW);
  });

  it('falls back to the saved forecast, marked with its time, when the request fails', async () => {
    TestBed.inject(SavedForecasts).save(KYIV, KYIV_SAVED);
    const conditions = create(() => [KYIV, TOKYO]);
    TestBed.tick();
    http.expectOne(() => true).flush(null, { status: 503, statusText: 'Service Unavailable' });
    await settle();

    expect(conditions().get(KYIV.id)).toEqual({
      temperature: -1,
      apparentTemperature: -5,
      weatherCode: 71,
      isDay: true,
      savedTime: '2026-12-05T14:30',
    });
    expect(conditions().has(TOKYO.id)).toBe(false);
  });

  it('sends nothing offline and shows saved copies', () => {
    online = false;
    TestBed.inject(SavedForecasts).save(KYIV, KYIV_SAVED);
    const conditions = create(() => [KYIV]);
    TestBed.tick();

    http.expectNone(() => true);
    expect(conditions().get(KYIV.id)?.savedTime).toBe('2026-12-05T14:30');
  });
});
