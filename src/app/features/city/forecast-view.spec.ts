import { parseForecast } from '../../core/forecast-client';
import { toForecastView } from './forecast-view';
import { HONOLULU_RESPONSE, NOW, TOKYO_RESPONSE, forecastResponse } from './forecast.fixtures';

// Vitest runs in Node: changing `process.env.TZ` at run time changes the device time zone.
declare const process: { env: Record<string, string | undefined> };

const DEVICE_TIME_ZONES = [
  'Europe/Kyiv',
  'UTC',
  'America/New_York',
  'Asia/Tokyo',
  'Pacific/Honolulu',
  'Pacific/Kiritimati', // UTC+14
  'Pacific/Pago_Pago', // UTC-11
];

function inDeviceTimeZone<T>(timeZone: string, run: () => T): T {
  const previous = process.env['TZ'];
  process.env['TZ'] = timeZone;
  try {
    return run();
  } finally {
    process.env['TZ'] = previous;
  }
}

const TOKYO = parseForecast(TOKYO_RESPONSE);
const HONOLULU = parseForecast(HONOLULU_RESPONSE);

describe('toForecastView', () => {
  describe.each(DEVICE_TIME_ZONES)('on a device in %s', (deviceTimeZone) => {
    it('starts Tokyo at its own today (6 December), not the device date', () => {
      const view = inDeviceTimeZone(deviceTimeZone, () => toForecastView(TOKYO, NOW));
      expect(view.days.map((day) => day.label).slice(0, 4)).toEqual([
        'Сьогодні',
        'Завтра',
        'Вівторок',
        'Середа',
      ]);
      expect(view.days.map((day) => day.dateText)).toEqual([
        '6 грудня',
        '7 грудня',
        '8 грудня',
        '9 грудня',
        '10 грудня',
        '11 грудня',
        '12 грудня',
      ]);
      expect(view.current.time).toBe('00:30');
    });

    it('starts Honolulu at its own today (5 December), not the device date', () => {
      const view = inDeviceTimeZone(deviceTimeZone, () => toForecastView(HONOLULU, NOW));
      expect(view.days.map((day) => day.label).slice(0, 3)).toEqual([
        'Сьогодні',
        'Завтра',
        'Понеділок',
      ]);
      expect(view.days[0].dateText).toBe('5 грудня');
      expect(view.current.time).toBe('05:30');
    });

    it("dates data from an earlier day in Tokyo, by Tokyo's calendar", () => {
      // Read at 23:50 on 5 December in Tokyo; it is 00:30 on 6 December there now.
      const lastNight = parseForecast(
        forecastResponse('Asia/Tokyo', 32_400, '2026-12-05T23:50', 5),
      );
      const view = inDeviceTimeZone(deviceTimeZone, () => toForecastView(lastNight, NOW));
      expect(view.current.asOf).toBe('5 грудня, 23:50');
    });

    it("gives only the time for data from Tokyo's today, whatever the device date", () => {
      const view = inDeviceTimeZone(deviceTimeZone, () => toForecastView(TOKYO, NOW));
      expect(view.current.asOf).toBe('00:30');
    });
  });

  it('shows exactly 7 days', () => {
    expect(toForecastView(TOKYO, NOW).days).toHaveLength(7);
  });

  it('drops days that are already past in the city (a forecast kept from yesterday)', () => {
    const yesterdays = parseForecast(forecastResponse('Asia/Tokyo', 32_400, '2026-12-05T22:00', 5));
    const days = toForecastView(yesterdays, NOW).days;
    expect(days).toHaveLength(6);
    expect(days[0]).toMatchObject({ date: '2026-12-06', label: 'Сьогодні' });
  });

  it('formats the current weather', () => {
    expect(toForecastView(TOKYO, NOW).current).toEqual({
      temperature: '0°',
      feelsLike: expect.stringMatching(/^[-−]4°$/),
      description: 'Мінлива хмарність',
      icon: 'partly_cloudy_night',
      wind: '4,2 м/с',
      humidity: '77%',
      time: '00:30',
      asOf: '00:30',
    });
  });

  it('formats a day', () => {
    const [today, tomorrow, , , , , last] = toForecastView(TOKYO, NOW).days;
    expect(today).toMatchObject({
      description: 'Ясно',
      icon: 'clear_day',
      max: '10°',
      precipitation: '0 мм',
      precipitationChance: '0%',
      dry: true,
    });
    expect(today.min).toMatch(/^[-−]3°$/);
    expect(tomorrow).toMatchObject({
      description: 'Невеликий дощ',
      icon: 'rainy_light',
      max: '11°',
      precipitation: '1,4 мм',
      precipitationChance: '10%',
      dry: false,
    });
    expect(last.precipitationChance).toBeNull();
  });

  it('shows every temperature in °F when asked, and nothing else changes', () => {
    const celsius = toForecastView(TOKYO, NOW);
    const view = toForecastView(TOKYO, NOW, 'fahrenheit');
    expect(view.current).toEqual({ ...celsius.current, temperature: '31°', feelsLike: '26°' });
    expect(view.days[0]).toEqual({ ...celsius.days[0], max: '51°', min: '27°' });
  });
});
