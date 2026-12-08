import { TestBed } from '@angular/core/testing';
import {
  HONOLULU_LOCATION,
  TOKYO_LOCATION,
  TOKYO_RESPONSE,
} from '../features/city/forecast.fixtures';
import { City } from './city.model';
import { parseForecast } from './forecast-client';
import { Forecast } from './forecast.model';
import { toCity } from './geocoding-client';
import {
  SAVED_FORECASTS_LIMIT,
  SAVED_FORECASTS_SCHEMA,
  SavedForecasts,
  parseSavedForecast,
} from './saved-forecasts';
import { MemoryStorage, ThrowingStorage } from './testing/memory-storage';
import { BROWSER_STORAGE } from './versioned-list-store';

const KEY = SAVED_FORECASTS_SCHEMA.key;
const TOKYO = toCity(TOKYO_LOCATION);
const HONOLULU = toCity(HONOLULU_LOCATION);
const FORECAST: Forecast = parseForecast(TOKYO_RESPONSE);
const SAVED_AT = Date.UTC(2026, 11, 5, 15, 30);

function cityNumber(n: number): City {
  return { ...TOKYO, id: 1000 + n, name: `Місто ${n}` };
}

describe('SavedForecasts', () => {
  let storage: Storage;

  function create(): SavedForecasts {
    TestBed.configureTestingModule({
      providers: [{ provide: BROWSER_STORAGE, useValue: storage }],
    });
    return TestBed.inject(SavedForecasts);
  }

  function stored(): { version: number; items: { city: City; savedAt: number }[] } {
    return JSON.parse(storage.getItem(KEY) ?? 'null');
  }

  beforeEach(() => {
    storage = new MemoryStorage();
  });

  it('finds nothing before anything is saved', () => {
    expect(create().get(TOKYO.id)).toBeUndefined();
  });

  it('saves the city, the forecast and the moment, and reads them back', () => {
    const saved = create();
    expect(saved.save(TOKYO, FORECAST, SAVED_AT)).toBe(true);
    expect(saved.get(TOKYO.id)).toEqual({ city: TOKYO, forecast: FORECAST, savedAt: SAVED_AT });
    expect(saved.get(HONOLULU.id)).toBeUndefined();
    expect(stored().version).toBe(2);
  });

  it('survives a new visit (reads storage, not memory)', () => {
    create().save(TOKYO, FORECAST, SAVED_AT);
    TestBed.resetTestingModule();
    expect(create().get(TOKYO.id)?.forecast).toEqual(FORECAST);
  });

  it('keeps one copy per city, the newest first', () => {
    const saved = create();
    saved.save(TOKYO, FORECAST, SAVED_AT);
    saved.save(HONOLULU, FORECAST, SAVED_AT + 1);
    const newer = { ...FORECAST, current: { ...FORECAST.current, temperature: 7 } };
    saved.save(TOKYO, newer, SAVED_AT + 2);

    expect(stored().items.map((item) => item.city.id)).toEqual([TOKYO.id, HONOLULU.id]);
    expect(saved.get(TOKYO.id)).toEqual({ city: TOKYO, forecast: newer, savedAt: SAVED_AT + 2 });
  });

  it(`keeps at most ${SAVED_FORECASTS_LIMIT} cities and drops the oldest`, () => {
    const saved = create();
    for (let n = 0; n <= SAVED_FORECASTS_LIMIT; n++) {
      saved.save(cityNumber(n), FORECAST, SAVED_AT + n);
    }
    expect(stored().items).toHaveLength(SAVED_FORECASTS_LIMIT);
    expect(saved.get(cityNumber(0).id)).toBeUndefined();
    expect(saved.get(cityNumber(1).id)).toBeDefined();
    expect(saved.get(cityNumber(SAVED_FORECASTS_LIMIT).id)).toBeDefined();
  });

  it('stores only known City fields', () => {
    create().save({ ...TOKYO, extra: 'x' } as City, FORECAST, SAVED_AT);
    expect(Object.keys(stored().items[0].city)).not.toContain('extra');
  });

  it('finds nothing in corrupted storage, then saves over it', () => {
    storage.setItem(KEY, '{not json');
    const saved = create();
    expect(saved.get(TOKYO.id)).toBeUndefined();
    saved.save(TOKYO, FORECAST, SAVED_AT);
    expect(saved.get(TOKYO.id)).toBeDefined();
  });

  it('ignores data with another schema version', () => {
    storage.setItem(
      KEY,
      JSON.stringify({
        version: 3,
        items: [{ city: TOKYO, forecast: FORECAST, savedAt: SAVED_AT }],
      }),
    );
    expect(create().get(TOKYO.id)).toBeUndefined();
  });

  it('skips a broken item and still finds the others', () => {
    storage.setItem(
      KEY,
      JSON.stringify({
        version: 2,
        items: [
          { city: TOKYO, forecast: { ...FORECAST, current: null }, savedAt: SAVED_AT },
          { city: HONOLULU, forecast: FORECAST, savedAt: SAVED_AT },
        ],
      }),
    );
    const saved = create();
    expect(saved.get(TOKYO.id)).toBeUndefined();
    expect(saved.get(HONOLULU.id)?.city).toEqual(HONOLULU);
  });

  it('drops copies saved as version 1, which have no hours, instead of crashing', () => {
    const oldDays = FORECAST.daily.map((day) => ({
      date: day.date,
      weatherCode: day.weatherCode,
      temperatureMin: day.temperatureMin,
      temperatureMax: day.temperatureMax,
      precipitationSum: day.precipitationSum,
      precipitationProbabilityMax: day.precipitationProbabilityMax,
    }));
    storage.setItem(
      KEY,
      JSON.stringify({
        version: 1,
        items: [
          {
            city: TOKYO,
            forecast: { ...FORECAST, hourly: undefined, daily: oldDays },
            savedAt: SAVED_AT,
          },
        ],
      }),
    );
    const saved = create();
    expect(saved.get(TOKYO.id)).toBeUndefined();
    expect(saved.save(TOKYO, FORECAST, SAVED_AT)).toBe(true);
    expect(stored().version).toBe(2);
    expect(saved.get(TOKYO.id)?.forecast).toEqual(FORECAST);
  });

  it('works without storage: saves nothing and finds nothing, without throwing', () => {
    storage = new ThrowingStorage();
    const saved = create();
    expect(saved.save(TOKYO, FORECAST, SAVED_AT)).toBe(false);
    expect(saved.get(TOKYO.id)).toBeUndefined();
  });
});

describe('parseSavedForecast', () => {
  const valid = { city: TOKYO, forecast: FORECAST, savedAt: SAVED_AT };
  const day = FORECAST.daily[0];
  const hour = FORECAST.hourly[0];

  it('reads a valid item', () => {
    expect(parseSavedForecast(JSON.parse(JSON.stringify(valid)))).toEqual(valid);
  });

  it('keeps a missing chance of precipitation as null', () => {
    const forecast = {
      ...FORECAST,
      daily: [{ ...day, precipitationProbabilityMax: null }],
    };
    expect(parseSavedForecast({ ...valid, forecast })?.forecast.daily[0]).toEqual({
      ...day,
      precipitationProbabilityMax: null,
    });
  });

  it('keeps a missing hourly chance of precipitation as null', () => {
    const forecast = { ...FORECAST, hourly: [{ ...hour, precipitationProbability: null }] };
    expect(parseSavedForecast({ ...valid, forecast })?.forecast.hourly).toEqual([
      { ...hour, precipitationProbability: null },
    ]);
  });

  it.each([
    ['not an object', 'Токіо'],
    ['no city', { ...valid, city: undefined }],
    ['a broken city', { ...valid, city: { ...TOKYO, id: 'x' } }],
    ['no savedAt', { ...valid, savedAt: undefined }],
    ['a non-numeric savedAt', { ...valid, savedAt: '2026-12-05' }],
    ['no forecast', { ...valid, forecast: null }],
    ['no time zone', { ...valid, forecast: { ...FORECAST, timezone: '' } }],
    ['no days', { ...valid, forecast: { ...FORECAST, daily: [] } }],
    [
      'a bad reading time',
      { ...valid, forecast: { ...FORECAST, current: { ...FORECAST.current, time: 'yesterday' } } },
    ],
    [
      'a missing temperature',
      {
        ...valid,
        forecast: { ...FORECAST, current: { ...FORECAST.current, temperature: null } },
      },
    ],
    [
      'a bad day',
      { ...valid, forecast: { ...FORECAST, daily: [day, { ...day, date: '2026-13-01' }] } },
    ],
    [
      'a non-numeric precipitation chance',
      {
        ...valid,
        forecast: { ...FORECAST, daily: [{ ...day, precipitationProbabilityMax: '60%' }] },
      },
    ],
    ['no hours', { ...valid, forecast: { ...FORECAST, hourly: undefined } }],
    [
      'a day without sunrise',
      { ...valid, forecast: { ...FORECAST, daily: [{ ...day, sunrise: undefined }] } },
    ],
    [
      'a day without the wind maximum',
      { ...valid, forecast: { ...FORECAST, daily: [{ ...day, windSpeedMax: null }] } },
    ],
    [
      'a bad hour',
      { ...valid, forecast: { ...FORECAST, hourly: [hour, { ...hour, time: '25:00' }] } },
    ],
    [
      'an hour without isDay',
      { ...valid, forecast: { ...FORECAST, hourly: [{ ...hour, isDay: 1 }] } },
    ],
  ])('rejects an item with %s', (_, raw) => {
    expect(parseSavedForecast(raw)).toBeNull();
  });
});
