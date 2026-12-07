import { deviceHour, greeting, skyPhase } from './sky';

describe('skyPhase', () => {
  it.each([
    [4, 'night'],
    [5, 'dawn'],
    [8, 'dawn'],
    [9, 'day'],
    [16, 'day'],
    [17, 'dusk'],
    [20, 'dusk'],
    [21, 'night'],
    [0, 'night'],
  ])('hour %i is %s', (hour, phase) => {
    expect(skyPhase(hour)).toBe(phase);
  });
});

describe('greeting', () => {
  it.each([
    [4, 'Доброї ночі'],
    [5, 'Доброго ранку'],
    [11, 'Доброго ранку'],
    [12, 'Добрий день'],
    [17, 'Добрий день'],
    [18, 'Добрий вечір'],
    [22, 'Добрий вечір'],
    [23, 'Доброї ночі'],
  ])('hour %i says «%s»', (hour, text) => {
    expect(greeting(hour)).toBe(text);
  });
});

describe('deviceHour', () => {
  it('returns an hour of the day', () => {
    const hour = deviceHour(Date.UTC(2026, 11, 7, 12, 0));
    expect(hour).toBeGreaterThanOrEqual(0);
    expect(hour).toBeLessThan(24);
  });
});
