import { HttpResourceRef, HttpResourceRequest, httpResource } from '@angular/common/http';
import { API_TIMEOUT_MS } from './api-timeout';
import { Coordinates, Forecast, ForecastApiResponse } from './forecast.model';

export const FORECAST_API_URL = 'https://api.open-meteo.com/v1/forecast';
export const FORECAST_DAYS = 7;

const CURRENT_FIELDS = [
  'temperature_2m',
  'apparent_temperature',
  'relative_humidity_2m',
  'weather_code',
  'wind_speed_10m',
  'wind_direction_10m',
  'is_day',
];
const DAILY_FIELDS = [
  'weather_code',
  'temperature_2m_max',
  'temperature_2m_min',
  'precipitation_sum',
  'precipitation_probability_max',
  'wind_speed_10m_max',
  'sunrise',
  'sunset',
  'daylight_duration',
];
const HOURLY_FIELDS = [
  'temperature_2m',
  'weather_code',
  'precipitation_probability',
  'wind_speed_10m',
  'is_day',
];

/**
 * Current weather + 7-day forecast (daily and hourly) as an `httpResource`. Call in an injection context, e.g. a
 * component field initializer:
 *
 *   readonly forecast = forecastResource(() => this.city());
 *
 * Returning `undefined` from `location` sends no request. A new location cancels the previous
 * request. Use `hasValue()`/`value()`, `isLoading()`, `error()` and `reload()` (for "retry").
 */
export function forecastResource(
  location: () => Coordinates | undefined,
): HttpResourceRef<Forecast | undefined> {
  return httpResource(
    () => {
      const coordinates = location();
      return coordinates ? forecastRequest(coordinates) : undefined;
    },
    { parse: parseForecast },
  );
}

/**
 * The Open-Meteo request: city-local times (`timezone=auto`), wind in m/s. Fails after
 * `API_TIMEOUT_MS` without an answer.
 */
export function forecastRequest({ latitude, longitude }: Coordinates): HttpResourceRequest {
  return {
    url: FORECAST_API_URL,
    timeout: API_TIMEOUT_MS,
    params: {
      latitude,
      longitude,
      timezone: 'auto',
      forecast_days: FORECAST_DAYS,
      wind_speed_unit: 'ms',
      current: CURRENT_FIELDS.join(','),
      daily: DAILY_FIELDS.join(','),
      hourly: HOURLY_FIELDS.join(','),
    },
  };
}

/** Maps the raw response to `Forecast`. Throws if it lacks the requested sections. */
export function parseForecast(raw: unknown): Forecast {
  if (!isForecastApiResponse(raw)) {
    throw new TypeError('Unexpected Open-Meteo forecast response');
  }
  const { current, daily, hourly } = raw;
  return {
    timezone: raw.timezone,
    utcOffsetSeconds: raw.utc_offset_seconds,
    current: {
      time: current.time,
      temperature: current.temperature_2m,
      apparentTemperature: current.apparent_temperature,
      weatherCode: current.weather_code,
      windSpeed: current.wind_speed_10m,
      windDirection: current.wind_direction_10m,
      relativeHumidity: current.relative_humidity_2m,
      isDay: current.is_day === 1,
    },
    daily: daily.time.map((date, i) => ({
      date,
      weatherCode: daily.weather_code[i],
      temperatureMin: daily.temperature_2m_min[i],
      temperatureMax: daily.temperature_2m_max[i],
      precipitationSum: daily.precipitation_sum[i],
      precipitationProbabilityMax: daily.precipitation_probability_max[i] ?? null,
      windSpeedMax: daily.wind_speed_10m_max[i],
      sunrise: daily.sunrise[i],
      sunset: daily.sunset[i],
      daylightDuration: daily.daylight_duration[i],
    })),
    hourly: hourly.time.map((time, i) => ({
      time,
      temperature: hourly.temperature_2m[i],
      weatherCode: hourly.weather_code[i],
      precipitationProbability: hourly.precipitation_probability[i] ?? null,
      windSpeed: hourly.wind_speed_10m[i],
      isDay: hourly.is_day[i] === 1,
    })),
  };
}

function isForecastApiResponse(raw: unknown): raw is ForecastApiResponse {
  if (typeof raw !== 'object' || raw === null) {
    return false;
  }
  const value = raw as Partial<ForecastApiResponse>;
  return (
    typeof value.timezone === 'string' &&
    typeof value.current?.time === 'string' &&
    Array.isArray(value.daily?.time) &&
    Array.isArray(value.hourly?.time)
  );
}
