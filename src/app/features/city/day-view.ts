import { Forecast } from '../../core/forecast.model';
import { IconName } from '../../shared/icons';
import { formatTime, isSameDay, parseLocalDateTime, zonedNow } from '../../shared/time';
import {
  TemperatureUnit,
  formatPercent,
  formatTemperature,
  formatWindSpeed,
} from '../../shared/units';
import { describeWeather } from '../../shared/weather-code';
import { DayView, toForecastView } from './forecast-view';

/** Display-ready strings for the day page. */
export interface DayDetailView extends DayView {
  /** Highest wind speed of the day, "6,3 м/с". */
  readonly windMax: string;
  /** Sunrise and sunset in the city's time, "07:41"; or one note for both in polar regions. */
  readonly sun:
    | { readonly kind: 'times'; readonly sunrise: string; readonly sunset: string }
    | { readonly kind: 'polar'; readonly note: string };
  /** The hours of the day; for the city's today, from its current hour on. */
  readonly hours: readonly HourView[];
}

export interface HourView {
  /** City-local time, "14:00". */
  readonly time: string;
  readonly description: string;
  readonly icon: IconName;
  readonly temperature: string;
  /** "40%", or `null` when the model has no value. */
  readonly precipitationChance: string | null;
  readonly wind: string;
}

const SECONDS_PER_DAY = 86_400;

/**
 * The view of one day of `forecast`, or `undefined` when the city page would not list it:
 * `date` is not a city-local ISO date ("2026-12-09"), lies before the city's today, or is not
 * among the loaded days. The label, date and summary match the city page's row. "Today" is the
 * city's today at the moment `now` (epoch ms), never the device's.
 */
export function toDayDetailView(
  forecast: Forecast,
  date: string,
  now: number,
  unit: TemperatureUnit = 'celsius',
): DayDetailView | undefined {
  const row = toForecastView(forecast, now, unit).days.find((day) => day.date === date);
  const daily = forecast.daily.find((day) => day.date === date);
  if (!row || !daily) {
    return undefined;
  }
  const today = zonedNow(forecast.timezone, now);
  const isToday = isSameDay(date, today);
  return {
    ...row,
    windMax: formatWindSpeed(daily.windSpeedMax),
    sun:
      daily.daylightDuration <= 0
        ? { kind: 'polar', note: 'Полярна ніч: сонце не сходить' }
        : daily.daylightDuration >= SECONDS_PER_DAY
          ? { kind: 'polar', note: 'Полярний день: сонце не заходить' }
          : { kind: 'times', sunrise: formatTime(daily.sunrise), sunset: formatTime(daily.sunset) },
    hours: forecast.hourly
      .filter(
        (hour) =>
          isSameDay(hour.time, date) &&
          (!isToday || parseLocalDateTime(hour.time).hour >= today.hour),
      )
      .map((hour) => {
        const weather = describeWeather(hour.weatherCode, hour.isDay);
        return {
          time: formatTime(hour.time),
          description: weather.label,
          icon: weather.icon,
          temperature: formatTemperature(hour.temperature, unit),
          precipitationChance:
            hour.precipitationProbability === null
              ? null
              : formatPercent(hour.precipitationProbability),
          wind: formatWindSpeed(hour.windSpeed),
        };
      }),
  };
}
