/** Units: temperature °C, wind speed m/s, wind direction degrees, precipitation mm, humidity %. */

export interface Coordinates {
  readonly latitude: number;
  readonly longitude: number;
}

/** Current weather and a 7-day forecast for one place. Plain JSON, safe to store as is. */
export interface Forecast {
  /** IANA time zone of the place, e.g. "Asia/Tokyo". Pass to `zonedNow()` from shared/time. */
  readonly timezone: string;
  readonly utcOffsetSeconds: number;
  readonly current: CurrentWeather;
  /** 7 days, starting with the city's today. */
  readonly daily: readonly DailyForecast[];
}

export interface CurrentWeather {
  /** City-local ISO time of the reading, e.g. "2026-12-05T23:15". Format with shared/time. */
  readonly time: string;
  readonly temperature: number;
  readonly apparentTemperature: number;
  /** WMO weather interpretation code (0 clear sky … 99 thunderstorm with hail). */
  readonly weatherCode: number;
  readonly windSpeed: number;
  readonly windDirection: number;
  readonly relativeHumidity: number;
  readonly isDay: boolean;
}

export interface DailyForecast {
  /** City-local ISO date, e.g. "2026-12-05". Format with shared/time. */
  readonly date: string;
  /** WMO weather interpretation code. */
  readonly weatherCode: number;
  readonly temperatureMin: number;
  readonly temperatureMax: number;
  readonly precipitationSum: number;
  /** Highest chance of precipitation that day; `null` when the model has no value. */
  readonly precipitationProbabilityMax: number | null;
}

/** Response of `/v1/forecast` for the fields requested by `forecastRequest()`. */
export interface ForecastApiResponse {
  timezone: string;
  utc_offset_seconds: number;
  current: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    is_day: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: (number | null)[];
  };
}
