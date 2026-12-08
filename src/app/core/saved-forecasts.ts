import { Service } from '@angular/core';
import { parseLocalDateTime } from '../shared/time';
import { City, parseStoredCity, storedCity } from './city.model';
import { CurrentWeather, DailyForecast, Forecast, HourlyForecast } from './forecast.model';
import { ListSchema, injectListStore } from './versioned-list-store';

/** The last forecast that loaded for one city, kept for when the network or the API fails. */
export interface SavedForecast {
  /**
   * The city as it was looked up. Saved too, because opening `/city/:id` starts with a
   * geocoding request, and that fails offline as well.
   */
  readonly city: City;
  readonly forecast: Forecast;
  /** When the forecast arrived, epoch ms. */
  readonly savedAt: number;
}

/** At most this many cities keep a saved forecast; the oldest copies are dropped first. */
export const SAVED_FORECASTS_LIMIT = 20;

/**
 * Saved forecasts in `localStorage`: `{"version":2,"items":[SavedForecast, ...]}`, newest
 * first, one item per city. About 20 KB per city, most of it the 168 hours.
 *
 * Version 2 added the hours, the wind maximum and sunrise/sunset of each day. Copies saved as
 * version 1 lack them and are dropped; the next forecast that loads is saved as version 2.
 */
export const SAVED_FORECASTS_SCHEMA: ListSchema<SavedForecast> = {
  key: 'weather.savedForecasts',
  version: 2,
  parseItem: parseSavedForecast,
};

/**
 * The last successful forecast per city, for the offline fallback on the city page. Reads go
 * straight to storage, so a copy saved in another tab is found too. When storage is unavailable
 * nothing is saved and nothing is found.
 */
@Service()
export class SavedForecasts {
  private readonly store = injectListStore(SAVED_FORECASTS_SCHEMA);

  /** The saved copy for the city with this geocoding id, if there is one. */
  get(cityId: number): SavedForecast | undefined {
    return this.store.read().find((item) => item.city.id === cityId);
  }

  /**
   * Saves `forecast` as the newest copy for `city`, replacing that city's older copy. Keeps at
   * most `SAVED_FORECASTS_LIMIT` cities. Returns `false` when storage is unavailable or full.
   */
  save(city: City, forecast: Forecast, savedAt: number = Date.now()): boolean {
    const others = this.store.read().filter((item) => item.city.id !== city.id);
    const item: SavedForecast = { city: storedCity(city), forecast, savedAt };
    return this.store.write([item, ...others].slice(0, SAVED_FORECASTS_LIMIT));
  }
}

/** A stored item, checked field by field. `null` if any part of it cannot be shown. */
export function parseSavedForecast(raw: unknown): SavedForecast | null {
  if (!isRecord(raw)) {
    return null;
  }
  const city = parseStoredCity(raw['city']);
  const forecast = parseStoredForecast(raw['forecast']);
  const savedAt = raw['savedAt'];
  if (!city || !forecast || !isFiniteNumber(savedAt) || savedAt <= 0) {
    return null;
  }
  return { city, forecast, savedAt };
}

function parseStoredForecast(raw: unknown): Forecast | null {
  if (!isRecord(raw)) {
    return null;
  }
  const { timezone, utcOffsetSeconds, daily, hourly } = raw;
  const current = parseCurrent(raw['current']);
  if (
    typeof timezone !== 'string' ||
    !timezone ||
    !isFiniteNumber(utcOffsetSeconds) ||
    !current ||
    !Array.isArray(daily) ||
    daily.length === 0 ||
    !Array.isArray(hourly)
  ) {
    return null;
  }
  const days = daily.map(parseDay);
  const hours = hourly.map(parseHour);
  if (days.some((day) => day === null) || hours.some((hour) => hour === null)) {
    return null;
  }
  return {
    timezone,
    utcOffsetSeconds,
    current,
    daily: days as DailyForecast[],
    hourly: hours as HourlyForecast[],
  };
}

function parseCurrent(raw: unknown): CurrentWeather | null {
  if (!isRecord(raw)) {
    return null;
  }
  const {
    time,
    temperature,
    apparentTemperature,
    weatherCode,
    windSpeed,
    windDirection,
    relativeHumidity,
    isDay,
  } = raw;
  if (
    !isLocalDateTime(time) ||
    !isFiniteNumber(temperature) ||
    !isFiniteNumber(apparentTemperature) ||
    !isFiniteNumber(weatherCode) ||
    !isFiniteNumber(windSpeed) ||
    !isFiniteNumber(windDirection) ||
    !isFiniteNumber(relativeHumidity) ||
    typeof isDay !== 'boolean'
  ) {
    return null;
  }
  return {
    time,
    temperature,
    apparentTemperature,
    weatherCode,
    windSpeed,
    windDirection,
    relativeHumidity,
    isDay,
  };
}

function parseDay(raw: unknown): DailyForecast | null {
  if (!isRecord(raw)) {
    return null;
  }
  const {
    date,
    weatherCode,
    temperatureMin,
    temperatureMax,
    precipitationSum,
    precipitationProbabilityMax,
    windSpeedMax,
    sunrise,
    sunset,
    daylightDuration,
  } = raw;
  if (
    !isLocalDateTime(date) ||
    !isFiniteNumber(weatherCode) ||
    !isFiniteNumber(temperatureMin) ||
    !isFiniteNumber(temperatureMax) ||
    !isFiniteNumber(precipitationSum) ||
    (precipitationProbabilityMax !== null && !isFiniteNumber(precipitationProbabilityMax)) ||
    !isFiniteNumber(windSpeedMax) ||
    !isLocalDateTime(sunrise) ||
    !isLocalDateTime(sunset) ||
    !isFiniteNumber(daylightDuration)
  ) {
    return null;
  }
  return {
    date,
    weatherCode,
    temperatureMin,
    temperatureMax,
    precipitationSum,
    precipitationProbabilityMax,
    windSpeedMax,
    sunrise,
    sunset,
    daylightDuration,
  };
}

function parseHour(raw: unknown): HourlyForecast | null {
  if (!isRecord(raw)) {
    return null;
  }
  const { time, temperature, weatherCode, precipitationProbability, windSpeed, isDay } = raw;
  if (
    !isLocalDateTime(time) ||
    !isFiniteNumber(temperature) ||
    !isFiniteNumber(weatherCode) ||
    (precipitationProbability !== null && !isFiniteNumber(precipitationProbability)) ||
    !isFiniteNumber(windSpeed) ||
    typeof isDay !== 'boolean'
  ) {
    return null;
  }
  return { time, temperature, weatherCode, precipitationProbability, windSpeed, isDay };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** An Open-Meteo local ISO date or date-time that `shared/time` can format. */
function isLocalDateTime(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }
  try {
    parseLocalDateTime(value);
    return true;
  } catch {
    return false;
  }
}
