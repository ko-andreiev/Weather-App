import { Conditions } from '../core/current-conditions';
import { IconName } from './icons';
import { formatTime } from './time';
import { formatTemperature } from './units';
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

export function conditionsView(conditions: Conditions): ConditionsView {
  const { label, icon } = describeWeather(conditions.weatherCode, conditions.isDay);
  return {
    temperature: formatTemperature(conditions.temperature),
    feelsLike: `відчувається як ${formatTemperature(conditions.apparentTemperature)}`,
    label,
    icon,
    savedNote: conditions.savedTime && `дані на ${formatTime(conditions.savedTime)}`,
  };
}
