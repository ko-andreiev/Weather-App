/** Number formatting for weather values, Ukrainian style ("3,4 мм", "−2°"). */

const LOCALE = 'uk';

const wholeNumber = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/** `"-3°"`, `"0°"`, `"12°"`: °C rounded to a whole degree. */
export function formatTemperature(celsius: number): string {
  // `|| 0` turns -0 into 0, so -0.3 is "0°", not "-0°".
  return `${wholeNumber.format(Math.round(celsius) || 0)}°`;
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
