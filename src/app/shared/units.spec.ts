import { formatPercent, formatPrecipitation, formatTemperature, formatWindSpeed } from './units';

describe('units', () => {
  it.each([
    [12.4, '12°'],
    [12.5, '13°'],
    [0, '0°'],
    [-0.3, '0°'],
    [-2.6, '-3°'],
  ])('formats temperature %s as %s', (value, expected) => {
    expect(formatTemperature(value).replace('−', '-')).toBe(expected);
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
