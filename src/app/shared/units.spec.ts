import {
  celsiusToFahrenheit,
  formatPercent,
  formatPrecipitation,
  formatTemperature,
  formatWindSpeed,
} from './units';

describe('units', () => {
  it.each([
    [12.4, '12°'],
    [12.5, '13°'],
    [0, '0°'],
    [-0.3, '0°'],
    [-2.6, '-3°'],
  ])('formats temperature %s as %s', (value, expected) => {
    expect(formatTemperature(value).replace('−', '-')).toBe(expected);
    expect(formatTemperature(value, 'celsius').replace('−', '-')).toBe(expected);
  });

  it.each([
    [0, 32],
    [100, 212],
    [-40, -40],
    [37, 98.6],
  ])('converts %s °C to %s °F', (celsius, fahrenheit) => {
    expect(celsiusToFahrenheit(celsius)).toBeCloseTo(fahrenheit, 10);
  });

  it.each([
    [0, '32°'],
    [12.4, '54°'],
    [-40, '-40°'],
    // -17.9 °C is -0.22 °F: no "-0°".
    [-17.9, '0°'],
    [-20, '-4°'],
    [35.3, '96°'],
  ])('formats temperature %s °C in °F as %s', (celsius, expected) => {
    expect(formatTemperature(celsius, 'fahrenheit').replace('−', '-')).toBe(expected);
  });

  it('formats wind speed with one decimal and a comma', () => {
    expect(formatWindSpeed(4.23)).toBe('4,2 м/с');
    expect(formatWindSpeed(3)).toBe('3 м/с');
  });

  it('formats precipitation in millimeters', () => {
    expect(formatPrecipitation(3.44)).toBe('3,4 мм');
    expect(formatPrecipitation(0)).toBe('0 мм');
  });

  it('formats percent', () => {
    expect(formatPercent(77)).toBe('77%');
  });
});
