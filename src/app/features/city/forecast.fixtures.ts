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

/** 7 days of forecast starting at `firstDay` (2026-12-DD, DD ≤ 24), Open-Meteo style. */
export function forecastResponse(
  timezone: string,
  utcOffsetSeconds: number,
  currentTime: string,
  firstDay: number,
): ForecastApiResponse {
  const days = Array.from({ length: 7 }, (_, i) => i);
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
      time: days.map((i) => `2026-12-${String(firstDay + i).padStart(2, '0')}`),
      weather_code: days.map((i) => [0, 61, 95, 3, 71, 45, 2][i]),
      temperature_2m_max: days.map((i) => 10 + i + 0.4),
      temperature_2m_min: days.map((i) => i - 2.6),
      precipitation_sum: days.map((i) => (i === 0 ? 0 : i + 0.44)),
      precipitation_probability_max: days.map((i) => (i === 6 ? null : i * 10)),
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
