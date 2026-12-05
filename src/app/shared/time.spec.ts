import {
  daysBetween,
  formatDate,
  formatDayLabel,
  formatTime,
  formatWeekday,
  isSameDay,
  parseLocalDateTime,
  zonedNow,
} from './time';

// Vitest runs in Node: changing `process.env.TZ` at run time changes the device time zone
// that `Date` and `Intl` use, which lets these tests run the same code "on" different devices.
declare const process: { env: Record<string, string | undefined> };

const DEVICE_TIME_ZONES = [
  'Europe/Kyiv',
  'America/Los_Angeles',
  'Asia/Tokyo',
  'Pacific/Kiritimati', // UTC+14
  'Pacific/Pago_Pago', // UTC-11
];

/** 2026-12-05 14:15 UTC = 23:15 on Saturday in Tokyo = 06:15 the same day in Los Angeles. */
const INSTANT = Date.UTC(2026, 11, 5, 14, 15);

function inDeviceTimeZone<T>(timeZone: string, run: () => T): T {
  const previous = process.env['TZ'];
  process.env['TZ'] = timeZone;
  try {
    return run();
  } finally {
    process.env['TZ'] = previous;
  }
}

/** Device offset in minutes at INSTANT, to prove the device time zone really changed. */
function deviceOffset(): number {
  const date = new Date();
  date.setTime(INSTANT);
  return date.getTimezoneOffset();
}

describe('time', () => {
  describe('device time zone switching (test harness sanity check)', () => {
    it('really changes the device time zone', () => {
      expect(inDeviceTimeZone('Asia/Tokyo', deviceOffset)).toBe(-540);
      expect(inDeviceTimeZone('Europe/Kyiv', deviceOffset)).toBe(-120);
      expect(inDeviceTimeZone('America/Los_Angeles', deviceOffset)).toBe(480);
    });
  });

  describe('output does not depend on the device time zone', () => {
    // A Tokyo forecast (timezone=auto) read on devices around the world.
    const tokyoCurrent = '2026-12-05T23:15';
    const tokyoDay = '2026-12-05';

    it.each(DEVICE_TIME_ZONES)('formats Tokyo local times the same on a device in %s', (tz) => {
      const result = inDeviceTimeZone(tz, () => ({
        time: formatTime(tokyoCurrent),
        date: formatDate(tokyoDay),
        weekday: formatWeekday(tokyoDay),
        currentWeekday: formatWeekday(tokyoCurrent, 'short'),
        parsed: parseLocalDateTime(tokyoCurrent),
      }));
      expect(result).toEqual({
        time: '23:15',
        date: '5 грудня',
        weekday: 'субота',
        currentWeekday: 'сб',
        parsed: { year: 2026, month: 12, day: 5, hour: 23, minute: 15 },
      });
    });

    it.each(DEVICE_TIME_ZONES)('gives the city time for one instant on a device in %s', (tz) => {
      const result = inDeviceTimeZone(tz, () => ({
        tokyo: formatTime(zonedNow('Asia/Tokyo', INSTANT)),
        tokyoDay: formatDate(zonedNow('Asia/Tokyo', INSTANT)),
        kyiv: formatTime(zonedNow('Europe/Kyiv', INSTANT)),
        newYork: formatTime(zonedNow('America/New_York', INSTANT)),
        kiritimatiDay: formatDate(zonedNow('Pacific/Kiritimati', INSTANT)),
      }));
      expect(result).toEqual({
        tokyo: '23:15',
        tokyoDay: '5 грудня',
        kyiv: '16:15',
        newYork: '09:15',
        kiritimatiDay: '6 грудня',
      });
    });

    it('does not shift date-only strings to the previous day west of UTC', () => {
      // `new Date('2026-12-05')` is UTC midnight, i.e. December 4 in Los Angeles.
      expect(inDeviceTimeZone('America/Los_Angeles', () => formatDate('2026-12-05'))).toBe(
        '5 грудня',
      );
    });
  });

  describe('parseLocalDateTime', () => {
    it('parses date-only strings as midnight', () => {
      expect(parseLocalDateTime('2026-01-31')).toEqual({
        year: 2026,
        month: 1,
        day: 31,
        hour: 0,
        minute: 0,
      });
    });

    it('accepts and drops seconds', () => {
      expect(formatTime('2026-01-31T07:04:59')).toBe('07:04');
    });

    it.each([
      '',
      '2026-12-05T23:15Z',
      '2026-12-05T23:15+09:00',
      '5.12.2026',
      '2026-02-30',
      '2026-12-05T24:00',
    ])('rejects %j', (value) => {
      expect(() => parseLocalDateTime(value)).toThrow(RangeError);
    });
  });

  describe('zonedNow', () => {
    it('follows daylight saving time', () => {
      expect(formatTime(zonedNow('Europe/Kyiv', Date.UTC(2026, 6, 1, 12, 0)))).toBe('15:00');
      expect(formatTime(zonedNow('Europe/Kyiv', Date.UTC(2026, 0, 1, 12, 0)))).toBe('14:00');
    });

    it('returns midnight as hour 0', () => {
      expect(zonedNow('Europe/Kyiv', Date.UTC(2026, 0, 1, 22, 0)).hour).toBe(0);
    });
  });

  describe('formatting', () => {
    it('formats weekdays in Ukrainian', () => {
      expect(formatWeekday('2026-12-07')).toBe('понеділок');
      expect(formatWeekday('2026-12-07', 'short')).toBe('пн');
    });

    it('formats dates in the genitive case', () => {
      expect(formatDate('2026-03-01')).toBe('1 березня');
    });
  });

  describe('day arithmetic', () => {
    const today = '2026-12-31T23:59';

    it('counts calendar days across a year boundary', () => {
      expect(daysBetween(today, '2027-01-01')).toBe(1);
      expect(daysBetween(today, '2026-12-31')).toBe(0);
      expect(daysBetween(today, '2026-12-30T00:00')).toBe(-1);
      expect(isSameDay('2026-12-31', today)).toBe(true);
    });

    it('labels forecast days relative to the city today', () => {
      expect(formatDayLabel('2026-12-31', today)).toBe('Сьогодні');
      expect(formatDayLabel('2027-01-01', today)).toBe('Завтра');
      expect(formatDayLabel('2027-01-02', today)).toBe('субота');
    });
  });
});
