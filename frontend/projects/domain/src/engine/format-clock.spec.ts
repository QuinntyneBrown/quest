import { formatClock } from './format-clock';

describe('formatClock', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [59, '0:59'],
    [60, '1:00'],
    [300, '5:00'],
    [700, '11:40'],
    [1500, '25:00'],
    [3599, '59:59'],
    [3600, '1:00:00'],
    [5025, '1:23:45'],
  ])('writes %i seconds as %s', (seconds, text) => {
    expect(formatClock(seconds)).toBe(text);
  });

  it('counts whole seconds, and nothing below zero', () => {
    expect(formatClock(59.9)).toBe('0:59');
    expect(formatClock(-5)).toBe('0:00');
  });
});
