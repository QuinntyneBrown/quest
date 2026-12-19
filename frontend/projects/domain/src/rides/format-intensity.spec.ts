import { formatIntensity } from './format-intensity';

describe('formatIntensity', () => {
  it('gives the level a ride starts at when it was never changed', () => {
    expect(formatIntensity([])).toBe('Intensity 5');
  });

  it('gives each change with the time it was made', () => {
    expect(formatIntensity([{ second: 750, level: 7 }])).toBe('Intensity 5 → 7 at 12:30');
    expect(
      formatIntensity([
        { second: 10, level: 6 },
        { second: 1200, level: 4 },
      ]),
    ).toBe('Intensity 5 → 6 at 0:10 → 4 at 20:00');
  });

  it('reads several presses within one second as the level they ended on', () => {
    expect(
      formatIntensity([
        { second: 10, level: 6 },
        { second: 10, level: 7 },
        { second: 10, level: 8 },
        { second: 900, level: 7 },
      ]),
    ).toBe('Intensity 5 → 8 at 0:10 → 7 at 15:00');
  });
});
