import { GeocodingApiLocation } from '../../core/city.model';
import { ForecastApiResponse } from '../../core/forecast.model';

/**
 * Test data. `NOW` is 2026-12-05 15:30 UTC: already Sunday 6 December 00:30 in Tokyo (UTC+9),
 * still Saturday 5 December 17:30 in Kyiv and 05:30 in Honolulu (UTC-10). A page that used the
 * device date instead of the city's would get "Сьогодні" wrong for one of them.
 */
export const NOW = Date.UTC(2026, 11, 5, 15, 30);

export const TOKYO_LOCATION: GeocodingApiLocation = {
  id: 1850147,
  name: 'Токіо',
  latitude: 35.6895,
  longitude: 139.69171,
  timezone: 'Asia/Tokyo',
  country: 'Японія',
  country_code: 'JP',
  admin1: 'Токіо',
};

export const HONOLULU_LOCATION: GeocodingApiLocation = {
  id: 5856195,
  name: 'Гонолулу',
  latitude: 21.30694,
  longitude: -157.85833,
  timezone: 'Pacific/Honolulu',
  country: 'США',
  country_code: 'US',
  admin1: 'Гаваї',
};

/**
 * 7 days of forecast starting at `firstDay` (2026-12-DD, DD ≤ 24), Open-Meteo style, with
 * every hour of those days. Hour `h` of day `i` is `i + h / 10` °C, its chance of precipitation
 * is `h * 4` % (none at 23:00), its wind `1 + h / 10` m/s; day from 08:00 to 16:59. Sunrise is
 * at 07:0i, sunset at 16:3i.
 */
export function forecastResponse(
  timezone: string,
  utcOffsetSeconds: number,
  currentTime: string,
  firstDay: number,
): ForecastApiResponse {
  const days = Array.from({ length: 7 }, (_, i) => i);
  const date = (i: number) => `2026-12-${String(firstDay + i).padStart(2, '0')}`;
  const hours = days.flatMap((i) => Array.from({ length: 24 }, (_, h) => ({ i, h })));
  return {
    timezone,
    utc_offset_seconds: utcOffsetSeconds,
    current: {
      time: currentTime,
      temperature_2m: -0.4,
      apparent_temperature: -3.6,
      relative_humidity_2m: 77,
      weather_code: 2,
      wind_speed_10m: 4.23,
      wind_direction_10m: 297,
      is_day: 0,
    },
    daily: {
      time: days.map(date),
      weather_code: days.map((i) => [0, 61, 95, 3, 71, 45, 2][i]),
      temperature_2m_max: days.map((i) => 10 + i + 0.4),
      temperature_2m_min: days.map((i) => i - 2.6),
      precipitation_sum: days.map((i) => (i === 0 ? 0 : i + 0.44)),
      precipitation_probability_max: days.map((i) => (i === 6 ? null : i * 10)),
      wind_speed_10m_max: days.map((i) => 5 + i + 0.25),
      sunrise: days.map((i) => `${date(i)}T07:0${i}`),
      sunset: days.map((i) => `${date(i)}T16:3${i}`),
      daylight_duration: days.map((i) => 34_200 + i * 60),
    },
    hourly: {
      time: hours.map(({ i, h }) => `${date(i)}T${String(h).padStart(2, '0')}:00`),
      temperature_2m: hours.map(({ i, h }) => i + h / 10),
      weather_code: hours.map(({ h }) => [0, 3, 61][h % 3]),
      precipitation_probability: hours.map(({ h }) => (h === 23 ? null : h * 4)),
      wind_speed_10m: hours.map(({ h }) => 1 + h / 10),
      is_day: hours.map(({ h }) => (h >= 8 && h < 17 ? 1 : 0)),
    },
  };
}

/** Tokyo, read at 00:30 local on 6 December. */
export const TOKYO_RESPONSE = forecastResponse('Asia/Tokyo', 32_400, '2026-12-06T00:30', 6);

/** Honolulu, read at 05:30 local on 5 December. */
export const HONOLULU_RESPONSE = forecastResponse(
  'Pacific/Honolulu',
  -36_000,
  '2026-12-05T05:30',
  5,
);
