import { conditionsView } from './conditions-view';

describe('conditionsView', () => {
  it('formats live conditions', () => {
    expect(
      conditionsView({
        temperature: -1.6,
        apparentTemperature: -6.2,
        weatherCode: 71,
        isDay: true,
      }),
    ).toEqual({
      temperature: '-2°',
      feelsLike: 'відчувається як -6°',
      label: 'Невеликий сніг',
      icon: 'weather_snowy',
      savedNote: undefined,
    });
  });

  it('shows the temperature and the feel in °F when asked', () => {
    const view = conditionsView(
      { temperature: -1.6, apparentTemperature: -6.2, weatherCode: 71, isDay: true },
      'fahrenheit',
    );
    expect(view.temperature).toBe('29°');
    expect(view.feelsLike).toBe('відчувається як 21°');
  });

  it('picks the night icon and notes the time of a saved copy', () => {
    const view = conditionsView({
      temperature: 3,
      apparentTemperature: 1,
      weatherCode: 0,
      isDay: false,
      savedTime: '2026-12-05T14:30',
    });
    expect(view.icon).toBe('clear_night');
    expect(view.savedNote).toBe('дані на 14:30');
  });
});
