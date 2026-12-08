import { Conditions } from '../core/current-conditions';
import { IconName } from './icons';
import { formatTime } from './time';
import { TemperatureUnit, formatTemperature } from './units';
import { describeWeather } from './weather-code';

/** Current weather ready to show: "−2°", "Невеликий сніг", "відчувається як −6°". */
export interface ConditionsView {
  readonly temperature: string;
  readonly feelsLike: string;
  readonly label: string;
  readonly icon: IconName;
  /** «дані на 14:30» for a saved copy, in the city's own time; absent for live data. */
  readonly savedNote?: string;
}

/** Temperatures are shown in `unit`. */
export function conditionsView(
  conditions: Conditions,
  unit: TemperatureUnit = 'celsius',
): ConditionsView {
  const { label, icon } = describeWeather(conditions.weatherCode, conditions.isDay);
  return {
    temperature: formatTemperature(conditions.temperature, unit),
    feelsLike: `відчувається як ${formatTemperature(conditions.apparentTemperature, unit)}`,
    label,
    icon,
    savedNote: conditions.savedTime && `дані на ${formatTime(conditions.savedTime)}`,
  };
}
