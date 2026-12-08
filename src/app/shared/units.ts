/** Number formatting for weather values, Ukrainian style ("3,4 мм", "−2°"). */

const LOCALE = 'uk';

const wholeNumber = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** The scale temperatures are shown in. The weather data itself is always in °C. */
export type TemperatureUnit = 'celsius' | 'fahrenheit';

export const TEMPERATURE_UNITS: readonly TemperatureUnit[] = ['celsius', 'fahrenheit'];

/** °C to °F, unrounded: 0 → 32, 100 → 212, -40 → -40. */
export function celsiusToFahrenheit(celsius: number): number {
  return (celsius * 9) / 5 + 32;
}

/**
 * `"-3°"`, `"0°"`, `"12°"`: a temperature given in °C, shown in `unit` and rounded to a whole
 * degree. The sign stays bare ("12°", not "12°C"): the header shows which scale is on.
 */
export function formatTemperature(celsius: number, unit: TemperatureUnit = 'celsius'): string {
  const value = unit === 'fahrenheit' ? celsiusToFahrenheit(celsius) : celsius;
  // `|| 0` turns -0 into 0, so -0.3 is "0°", not "-0°".
  return `${wholeNumber.format(Math.round(value) || 0)}°`;
}

/** `"4,2 м/с"`. */
export function formatWindSpeed(metersPerSecond: number): string {
  return `${oneDecimal.format(metersPerSecond)} м/с`;
}

/** `"3,4 мм"`. */
export function formatPrecipitation(millimeters: number): string {
  return `${oneDecimal.format(millimeters)} мм`;
}

/** `"77%"`. */
export function formatPercent(percent: number): string {
  return `${wholeNumber.format(Math.round(percent))}%`;
}
