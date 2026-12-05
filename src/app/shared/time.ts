/**
 * Date and time helpers. Every date or time shown in the app goes through this file.
 *
 * Open-Meteo, called with `timezone=auto`, returns times as local wall-clock strings of the
 * city ("2026-12-05T23:15", "2026-12-05") with no offset. `new Date(string)` would read them in
 * the device time zone (or as UTC for date-only strings) and shift them, so they are parsed
 * here into plain `LocalDateTime` values instead. Formatting places that wall clock on the UTC
 * time line and formats it with `timeZone: 'UTC'`, so the output never depends on the device
 * time zone.
 */

/** A wall-clock date and time in a city's own time zone. Carries no offset. */
export interface LocalDateTime {
  readonly year: number;
  /** 1–12. */
  readonly month: number;
  /** 1–31. */
  readonly day: number;
  /** 0–23; 0 for date-only values. */
  readonly hour: number;
  /** 0–59; 0 for date-only values. */
  readonly minute: number;
}

/** A local ISO string from Open-Meteo, or an already parsed value. */
export type LocalDateTimeInput = LocalDateTime | string;

export type WeekdayStyle = 'long' | 'short';

const LOCALE = 'uk';
const MS_PER_DAY = 86_400_000;
const LOCAL_ISO = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?$/;

const dateFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
});
const weekdayFormats: Record<WeekdayStyle, Intl.DateTimeFormat> = {
  long: new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', weekday: 'long' }),
  short: new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', weekday: 'short' }),
};
const zonedPartsFormats = new Map<string, Intl.DateTimeFormat>();

/**
 * Parses an Open-Meteo local ISO string: `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm[:ss]`.
 * Seconds are dropped. Throws `RangeError` for anything else, including impossible dates.
 */
export function parseLocalDateTime(value: string): LocalDateTime {
  const match = LOCAL_ISO.exec(value);
  if (!match) {
    throw new RangeError(`Not a local ISO date/time: "${value}"`);
  }
  const [, year, month, day, hour = '0', minute = '0', second = '0'] = match;
  const result: LocalDateTime = {
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
  };
  const check = new Date(toUtcMillis(result));
  if (
    check.getUTCFullYear() !== result.year ||
    check.getUTCMonth() + 1 !== result.month ||
    check.getUTCDate() !== result.day ||
    result.hour > 23 ||
    result.minute > 59 ||
    Number(second) > 59
  ) {
    throw new RangeError(`Not a valid local date/time: "${value}"`);
  }
  return result;
}

/**
 * The current wall-clock time in an IANA time zone (e.g. `Forecast.timezone`).
 * `now` is an epoch timestamp in milliseconds; pass it in tests.
 */
export function zonedNow(timeZone: string, now: number = Date.now()): LocalDateTime {
  let format = zonedPartsFormats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23',
    });
    zonedPartsFormats.set(timeZone, format);
  }
  const parts: Partial<Record<Intl.DateTimeFormatPartTypes, number>> = {};
  for (const part of format.formatToParts(now)) {
    parts[part.type] = Number(part.value);
  }
  return {
    year: parts.year ?? 0,
    month: parts.month ?? 0,
    day: parts.day ?? 0,
    hour: (parts.hour ?? 0) % 24,
    minute: parts.minute ?? 0,
  };
}

/** `"09:05"`: 24-hour time. */
export function formatTime(value: LocalDateTimeInput): string {
  const { hour, minute } = toLocal(value);
  return `${pad2(hour)}:${pad2(minute)}`;
}

/** `"5 грудня"`: day and month name. */
export function formatDate(value: LocalDateTimeInput): string {
  return dateFormat.format(toUtcMillis(toLocal(value)));
}

/** `"субота"` (long, default) or `"сб"` (short). */
export function formatWeekday(value: LocalDateTimeInput, style: WeekdayStyle = 'long'): string {
  return weekdayFormats[style].format(toUtcMillis(toLocal(value)));
}

/**
 * Label for a forecast day relative to the city's today: `"Сьогодні"`, `"Завтра"`,
 * otherwise the weekday (`"понеділок"`). Get `today` from `zonedNow(timeZone)`.
 */
export function formatDayLabel(value: LocalDateTimeInput, today: LocalDateTimeInput): string {
  switch (daysBetween(today, value)) {
    case 0:
      return 'Сьогодні';
    case 1:
      return 'Завтра';
    default:
      return formatWeekday(value);
  }
}

/** Whole calendar days from `from` to `to` (times of day are ignored). Negative if `to` is earlier. */
export function daysBetween(from: LocalDateTimeInput, to: LocalDateTimeInput): number {
  return Math.round((startOfDayMillis(toLocal(to)) - startOfDayMillis(toLocal(from))) / MS_PER_DAY);
}

/** True when both values fall on the same calendar day. */
export function isSameDay(a: LocalDateTimeInput, b: LocalDateTimeInput): boolean {
  return daysBetween(a, b) === 0;
}

function toLocal(value: LocalDateTimeInput): LocalDateTime {
  return typeof value === 'string' ? parseLocalDateTime(value) : value;
}

/** Places the wall clock on the UTC time line. Only meaningful with `timeZone: 'UTC'`. */
function toUtcMillis({ year, month, day, hour, minute }: LocalDateTime): number {
  return Date.UTC(year, month - 1, day, hour, minute);
}

function startOfDayMillis({ year, month, day }: LocalDateTime): number {
  return Date.UTC(year, month - 1, day);
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}
