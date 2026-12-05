import { WEATHER_CODES, describeWeather } from './weather-code';

/** The codes listed in the Open-Meteo forecast API docs. */
const DOCUMENTED_CODES = [
  0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86,
  95, 96, 99,
];

describe('describeWeather', () => {
  it('covers exactly the documented codes', () => {
    expect(Object.keys(WEATHER_CODES).map(Number)).toEqual(DOCUMENTED_CODES);
  });

  it.each(DOCUMENTED_CODES)('gives code %i a Ukrainian label and an icon', (code) => {
    const { label, icon } = describeWeather(code);
    expect(label).toMatch(/^[А-ЯІЇЄҐ][а-яіїєґ' ]+$/);
    expect(icon).toMatch(/^[a-z_]+$/);
  });

  it('gives every code its own label', () => {
    const labels = DOCUMENTED_CODES.map((code) => describeWeather(code).label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it.each([
    [0, 'Ясно', 'clear_day'],
    [3, 'Хмарно', 'cloud'],
    [61, 'Невеликий дощ', 'rainy_light'],
    [75, 'Сильний сніг', 'snowing_heavy'],
    [95, 'Гроза', 'thunderstorm'],
    [99, 'Гроза з сильним градом', 'weather_hail'],
  ])('describes %i as "%s" (%s)', (code, label, icon) => {
    expect(describeWeather(code)).toEqual({ label, icon });
  });

  it('uses a moon icon at night for clear and partly cloudy skies', () => {
    expect(describeWeather(0, false).icon).toBe('clear_night');
    expect(describeWeather(1, false).icon).toBe('clear_night');
    expect(describeWeather(2, false).icon).toBe('partly_cloudy_night');
  });

  it('keeps the same icon at night when there is no night variant', () => {
    expect(describeWeather(63, false)).toEqual(describeWeather(63, true));
  });

  it.each([4, 50, 100, -1, Number.NaN])('falls back for unknown code %s', (code) => {
    expect(describeWeather(code)).toEqual({
      label: 'Погодні умови невідомі',
      icon: 'question_mark',
    });
  });
});
