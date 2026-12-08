import { parseForecast } from '../../core/forecast-client';
import { Forecast } from '../../core/forecast.model';
import { toDayDetailView } from './day-view';
import { HONOLULU_RESPONSE, NOW, TOKYO_RESPONSE } from './forecast.fixtures';

// NOW is 00:30 on 6 December in Tokyo (forecast 6–12 December), 05:30 on 5 December in Honolulu.
const TOKYO: Forecast = parseForecast(TOKYO_RESPONSE);
const HONOLULU: Forecast = parseForecast(HONOLULU_RESPONSE);
const HOUR = 3_600_000;

describe('toDayDetailView', () => {
  it('builds the summary of a day like its row on the city page, plus wind and sun', () => {
    const day = toDayDetailView(TOKYO, '2026-12-07', NOW);
    expect(day).toMatchObject({
      date: '2026-12-07',
      label: 'Завтра',
      dateText: '7 грудня',
      description: 'Невеликий дощ',
      icon: 'rainy_light',
      max: '11°',
      min: '-2°',
      precipitation: '1,4 мм',
      precipitationChance: '10%',
      windMax: '6,3 м/с',
      sun: { kind: 'times', sunrise: '07:01', sunset: '16:31' },
    });
  });

  it('lists every hour of a later day from 00:00, in the city time', () => {
    const hours = toDayDetailView(TOKYO, '2026-12-07', NOW)?.hours ?? [];
    expect(hours).toHaveLength(24);
    expect(hours[0]).toEqual({
      time: '00:00',
      description: 'Ясно',
      icon: 'clear_night',
      temperature: '1°',
      precipitationChance: '0%',
      wind: '1 м/с',
    });
    expect(hours[9]).toEqual({
      time: '09:00',
      description: 'Ясно',
      icon: 'clear_day',
      temperature: '2°',
      precipitationChance: '36%',
      wind: '1,9 м/с',
    });
    expect(hours[23]).toMatchObject({ time: '23:00', precipitationChance: null });
  });

  it("starts the city's today at its current hour, not the device's", () => {
    // 05:30 in Honolulu: the hours from 05:00 to 23:00.
    const honolulu = toDayDetailView(HONOLULU, '2026-12-05', NOW);
    expect(honolulu?.label).toBe('Сьогодні');
    expect(honolulu?.hours.map((hour) => hour.time)).toEqual(
      Array.from({ length: 19 }, (_, i) => `${String(i + 5).padStart(2, '0')}:00`),
    );

    // 14:59 in Tokyo.
    const tokyo = toDayDetailView(TOKYO, '2026-12-06', NOW + 14 * HOUR + 29 * 60_000);
    expect(tokyo?.hours[0].time).toBe('14:00');
    expect(tokyo?.hours).toHaveLength(10);
  });

  it('shows temperatures in °F when asked', () => {
    const day = toDayDetailView(TOKYO, '2026-12-07', NOW, 'fahrenheit');
    expect(day?.max).toBe('53°');
    expect(day?.min).toBe('29°');
    expect(day?.hours[0].temperature).toBe('34°');
  });

  it('notes polar night and polar day instead of sun times', () => {
    const withDaylight = (seconds: number): Forecast => ({
      ...TOKYO,
      daily: TOKYO.daily.map((day) => ({
        ...day,
        sunrise: `${day.date}T00:00`,
        sunset: `${day.date}T00:00`,
        daylightDuration: seconds,
      })),
    });
    expect(toDayDetailView(withDaylight(0), '2026-12-07', NOW)?.sun).toEqual({
      kind: 'polar',
      note: 'Полярна ніч: сонце не сходить',
    });
    expect(toDayDetailView(withDaylight(86_400), '2026-12-07', NOW)?.sun).toEqual({
      kind: 'polar',
      note: 'Полярний день: сонце не заходить',
    });
  });

  it.each([
    ['a day before the city today', '2026-12-05'],
    ['a day after the last loaded one', '2026-12-13'],
    ['a word', 'tomorrow'],
    ['a date without a leading zero', '2026-12-7'],
    ['an impossible date', '2026-02-30'],
    ['an empty string', ''],
  ])('gives nothing for %s', (_, date) => {
    expect(toDayDetailView(TOKYO, date, NOW)).toBeUndefined();
  });

  it("moves the day's label to «Сьогодні» once the city's day comes", () => {
    const nextMidnight = NOW + 23 * HOUR + 30 * 60_000; // 00:00 on 7 December in Tokyo
    const day = toDayDetailView(TOKYO, '2026-12-07', nextMidnight);
    expect(day?.label).toBe('Сьогодні');
    expect(day?.hours).toHaveLength(24);
    expect(toDayDetailView(TOKYO, '2026-12-06', nextMidnight)).toBeUndefined();
  });
});
