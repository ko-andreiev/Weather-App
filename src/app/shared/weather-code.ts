import { IconName } from './icons';

/**
 * WMO weather interpretation codes (as used by Open-Meteo `weather_code`) → Ukrainian text and
 * an icon name from `icons.ts`. Codes: https://open-meteo.com/en/docs ("WMO Weather
 * interpretation codes").
 */

export interface WeatherDescription {
  /** Ukrainian text for users, e.g. "Невеликий дощ". */
  readonly label: string;
  /** Registered SVG icon, e.g. "rainy". */
  readonly icon: IconName;
}

interface WeatherCodeEntry {
  readonly label: string;
  readonly icon: IconName;
  /** Icon at night, when it differs (sun → moon). */
  readonly nightIcon?: IconName;
}

/** Every code Open-Meteo documents. Other values in 0–99 exist in WMO 4677 but are not sent. */
export const WEATHER_CODES: Readonly<Record<number, WeatherCodeEntry>> = {
  0: { label: 'Ясно', icon: 'clear_day', nightIcon: 'clear_night' },
  1: { label: 'Переважно ясно', icon: 'clear_day', nightIcon: 'clear_night' },
  2: { label: 'Мінлива хмарність', icon: 'partly_cloudy_day', nightIcon: 'partly_cloudy_night' },
  3: { label: 'Хмарно', icon: 'cloud' },
  45: { label: 'Туман', icon: 'foggy' },
  48: { label: 'Туман з памороззю', icon: 'foggy' },
  51: { label: 'Слабка мряка', icon: 'rainy_light' },
  53: { label: 'Мряка', icon: 'rainy_light' },
  55: { label: 'Сильна мряка', icon: 'rainy_light' },
  56: { label: 'Слабка крижана мряка', icon: 'weather_mix' },
  57: { label: 'Сильна крижана мряка', icon: 'weather_mix' },
  61: { label: 'Невеликий дощ', icon: 'rainy_light' },
  63: { label: 'Дощ', icon: 'rainy' },
  65: { label: 'Сильний дощ', icon: 'rainy_heavy' },
  66: { label: 'Слабкий крижаний дощ', icon: 'weather_mix' },
  67: { label: 'Сильний крижаний дощ', icon: 'weather_mix' },
  71: { label: 'Невеликий сніг', icon: 'weather_snowy' },
  73: { label: 'Сніг', icon: 'weather_snowy' },
  75: { label: 'Сильний сніг', icon: 'snowing_heavy' },
  77: { label: 'Снігова крупа', icon: 'grain' },
  80: { label: 'Невелика злива', icon: 'rainy' },
  81: { label: 'Злива', icon: 'rainy' },
  82: { label: 'Сильна злива', icon: 'rainy_heavy' },
  85: { label: 'Невеликий снігопад', icon: 'weather_snowy' },
  86: { label: 'Сильний снігопад', icon: 'snowing_heavy' },
  95: { label: 'Гроза', icon: 'thunderstorm' },
  96: { label: 'Гроза з невеликим градом', icon: 'weather_hail' },
  99: { label: 'Гроза з сильним градом', icon: 'weather_hail' },
};

const UNKNOWN: WeatherDescription = { label: 'Погодні умови невідомі', icon: 'question_mark' };

/** Text and icon for a WMO code. `isDay: false` picks a moon icon where there is one. */
export function describeWeather(code: number, isDay = true): WeatherDescription {
  const entry = WEATHER_CODES[code];
  if (!entry) {
    return UNKNOWN;
  }
  return { label: entry.label, icon: (!isDay && entry.nightIcon) || entry.icon };
}
