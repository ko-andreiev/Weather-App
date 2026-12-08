import { FORECAST_DAYS } from '../../core/forecast-client';
import { Forecast } from '../../core/forecast.model';
import {
  daysBetween,
  formatDate,
  formatDayLabel,
  formatTime,
  isSameDay,
  zonedNow,
} from '../../shared/time';
import {
  TemperatureUnit,
  formatPercent,
  formatPrecipitation,
  formatTemperature,
  formatWindSpeed,
} from '../../shared/units';
import { IconName } from '../../shared/icons';
import { describeWeather } from '../../shared/weather-code';

/** Display-ready strings for the city page, built once per forecast instead of in the template. */
export interface ForecastView {
  readonly current: CurrentView;
  readonly days: readonly DayView[];
}

export interface CurrentView {
  readonly temperature: string;
  readonly feelsLike: string;
  readonly description: string;
  readonly icon: IconName;
  readonly wind: string;
  readonly humidity: string;
  /** City-local time of the reading, "23:15". */
  readonly time: string;
  /**
   * When the data is from, for "дані на …": "23:15", or "4 грудня, 23:15" when the reading is
   * from an earlier day than the city's today.
   */
  readonly asOf: string;
}

export interface DayView {
  /** City-local ISO date; unique, use it to `track`. */
  readonly date: string;
  /** "Сьогодні", "Завтра" or the weekday ("Понеділок"), relative to the city's today. */
  readonly label: string;
  /** "5 грудня". */
  readonly dateText: string;
  readonly description: string;
  readonly icon: IconName;
  readonly max: string;
  readonly min: string;
  readonly precipitation: string;
  /** "60%", or `null` when the model has no value. */
  readonly precipitationChance: string | null;
  /** True when no precipitation is expected (to mute it). */
  readonly dry: boolean;
}

/**
 * Builds the view of a forecast. "Today" is the city's today, from `forecast.timezone` and the
 * moment `now` (epoch ms), never the device's date. Days before the city's today (a forecast
 * kept from yesterday) are dropped, and at most 7 days are shown. Temperatures are shown in
 * `unit`.
 */
export function toForecastView(
  forecast: Forecast,
  now: number,
  unit: TemperatureUnit = 'celsius',
): ForecastView {
  const today = zonedNow(forecast.timezone, now);
  const { current } = forecast;
  const currentWeather = describeWeather(current.weatherCode, current.isDay);
  return {
    current: {
      temperature: formatTemperature(current.temperature, unit),
      feelsLike: formatTemperature(current.apparentTemperature, unit),
      description: currentWeather.label,
      icon: currentWeather.icon,
      wind: formatWindSpeed(current.windSpeed),
      humidity: formatPercent(current.relativeHumidity),
      time: formatTime(current.time),
      asOf: isSameDay(current.time, today)
        ? formatTime(current.time)
        : `${formatDate(current.time)}, ${formatTime(current.time)}`,
    },
    days: forecast.daily
      .filter((day) => daysBetween(today, day.date) >= 0)
      .slice(0, FORECAST_DAYS)
      .map((day) => {
        const weather = describeWeather(day.weatherCode);
        return {
          date: day.date,
          label: capitalize(formatDayLabel(day.date, today)),
          dateText: formatDate(day.date),
          description: weather.label,
          icon: weather.icon,
          max: formatTemperature(day.temperatureMax, unit),
          min: formatTemperature(day.temperatureMin, unit),
          precipitation: formatPrecipitation(day.precipitationSum),
          precipitationChance:
            day.precipitationProbabilityMax === null
              ? null
              : formatPercent(day.precipitationProbabilityMax),
          dry: day.precipitationSum === 0,
        };
      }),
  };
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('uk') + text.slice(1);
}
