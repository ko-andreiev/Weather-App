import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FORECAST_API_URL, forecastResource, parseForecast } from './forecast-client';
import { Coordinates, Forecast, ForecastApiResponse } from './forecast.model';

const TOKYO: Coordinates = { latitude: 35.6895, longitude: 139.69171 };

const TOKYO_RESPONSE: ForecastApiResponse = {
  timezone: 'Asia/Tokyo',
  utc_offset_seconds: 32400,
  current: {
    time: '2026-12-05T23:15',
    temperature_2m: 9.1,
    apparent_temperature: 7.5,
    relative_humidity_2m: 77,
    weather_code: 1,
    wind_speed_10m: 0.89,
    wind_direction_10m: 297,
    is_day: 0,
  },
  daily: {
    time: ['2026-12-05', '2026-12-06'],
    weather_code: [2, 61],
    temperature_2m_max: [16.5, 12.3],
    temperature_2m_min: [5.3, 8.5],
    precipitation_sum: [0, 3.4],
    precipitation_probability_max: [0, null],
    wind_speed_10m_max: [5.2, 8.04],
    sunrise: ['2026-12-05T06:38', '2026-12-06T06:39'],
    sunset: ['2026-12-05T16:28', '2026-12-06T16:28'],
    daylight_duration: [35_400.5, 35_340],
  },
  hourly: {
    time: ['2026-12-05T00:00', '2026-12-05T01:00'],
    temperature_2m: [7.1, 6.8],
    weather_code: [3, 61],
    precipitation_probability: [10, null],
    wind_speed_10m: [1.2, 2.5],
    is_day: [0, 1],
  },
};

const TOKYO_FORECAST: Forecast = {
  timezone: 'Asia/Tokyo',
  utcOffsetSeconds: 32400,
  current: {
    time: '2026-12-05T23:15',
    temperature: 9.1,
    apparentTemperature: 7.5,
    weatherCode: 1,
    windSpeed: 0.89,
    windDirection: 297,
    relativeHumidity: 77,
    isDay: false,
  },
  daily: [
    {
      date: '2026-12-05',
      weatherCode: 2,
      temperatureMin: 5.3,
      temperatureMax: 16.5,
      precipitationSum: 0,
      precipitationProbabilityMax: 0,
      windSpeedMax: 5.2,
      sunrise: '2026-12-05T06:38',
      sunset: '2026-12-05T16:28',
      daylightDuration: 35_400.5,
    },
    {
      date: '2026-12-06',
      weatherCode: 61,
      temperatureMin: 8.5,
      temperatureMax: 12.3,
      precipitationSum: 3.4,
      precipitationProbabilityMax: null,
      windSpeedMax: 8.04,
      sunrise: '2026-12-06T06:39',
      sunset: '2026-12-06T16:28',
      daylightDuration: 35_340,
    },
  ],
  hourly: [
    {
      time: '2026-12-05T00:00',
      temperature: 7.1,
      weatherCode: 3,
      precipitationProbability: 10,
      windSpeed: 1.2,
      isDay: false,
    },
    {
      time: '2026-12-05T01:00',
      temperature: 6.8,
      weatherCode: 61,
      precipitationProbability: null,
      windSpeed: 2.5,
      isDay: true,
    },
  ],
};

describe('forecastResource', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function create(location: () => Coordinates | undefined) {
    return TestBed.runInInjectionContext(() => forecastResource(location));
  }

  async function settle(): Promise<void> {
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('requests city-local current weather, 7 days and their hours, then maps the response', async () => {
    const forecast = create(() => TOKYO);
    TestBed.tick();

    const req = http.expectOne((r) => r.url === FORECAST_API_URL);
    const params = req.request.params;
    expect(req.request.method).toBe('GET');
    expect(params.get('latitude')).toBe('35.6895');
    expect(params.get('longitude')).toBe('139.69171');
    expect(params.get('timezone')).toBe('auto');
    expect(params.get('forecast_days')).toBe('7');
    expect(params.get('wind_speed_unit')).toBe('ms');
    expect(params.get('current')?.split(',')).toEqual([
      'temperature_2m',
      'apparent_temperature',
      'relative_humidity_2m',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'is_day',
    ]);
    expect(params.get('daily')?.split(',')).toEqual([
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_sum',
      'precipitation_probability_max',
      'wind_speed_10m_max',
      'sunrise',
      'sunset',
      'daylight_duration',
    ]);
    expect(params.get('hourly')?.split(',')).toEqual([
      'temperature_2m',
      'weather_code',
      'precipitation_probability',
      'wind_speed_10m',
      'is_day',
    ]);
    expect(forecast.isLoading()).toBe(true);

    req.flush(TOKYO_RESPONSE);
    await settle();

    expect(forecast.hasValue()).toBe(true);
    expect(forecast.value()).toEqual(TOKYO_FORECAST);
  });

  it('sends no request while the location is undefined, then loads when it is set', async () => {
    const location = signal<Coordinates | undefined>(undefined);
    const forecast = create(location);
    TestBed.tick();
    http.expectNone(() => true);
    expect(forecast.value()).toBeUndefined();

    location.set(TOKYO);
    TestBed.tick();
    http.expectOne((r) => r.url === FORECAST_API_URL).flush(TOKYO_RESPONSE);
    await settle();
    expect(forecast.value()?.timezone).toBe('Asia/Tokyo');
  });

  it('exposes errors and recovers on reload (retry)', async () => {
    const forecast = create(() => TOKYO);
    TestBed.tick();
    http
      .expectOne((r) => r.url === FORECAST_API_URL)
      .flush(null, { status: 503, statusText: 'Service Unavailable' });
    await settle();
    expect(forecast.status()).toBe('error');
    expect(forecast.error()).toBeTruthy();

    forecast.reload();
    TestBed.tick();
    http.expectOne((r) => r.url === FORECAST_API_URL).flush(TOKYO_RESPONSE);
    await settle();
    expect(forecast.value()).toEqual(TOKYO_FORECAST);
  });

  it('reports a network failure as an error', async () => {
    const forecast = create(() => TOKYO);
    TestBed.tick();
    http.expectOne((r) => r.url === FORECAST_API_URL).error(new ProgressEvent('error'));
    await settle();
    expect(forecast.status()).toBe('error');
  });

  it('reports a malformed response as an error', async () => {
    const forecast = create(() => TOKYO);
    TestBed.tick();
    http.expectOne((r) => r.url === FORECAST_API_URL).flush({ reason: 'nope' });
    await settle();
    expect(forecast.status()).toBe('error');
  });
});

describe('parseForecast', () => {
  it.each([null, 'text', {}, { timezone: 'UTC', current: {}, daily: {} }])('rejects %j', (raw) => {
    expect(() => parseForecast(raw)).toThrow(TypeError);
  });

  it('rejects a response without the hourly section', () => {
    expect(() => parseForecast({ ...TOKYO_RESPONSE, hourly: undefined })).toThrow(TypeError);
  });
});
