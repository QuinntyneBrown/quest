import { METRES_PER_REVOLUTION, speedFromCadence } from './speed-from-cadence';

describe('speedFromCadence', () => {
  it('is nothing at 0 rpm', () => {
    expect(speedFromCadence(0)).toBe(0);
  });

  it('rises with the cadence', () => {
    expect(speedFromCadence(60)).toBe(METRES_PER_REVOLUTION);
    expect(speedFromCadence(90)).toBe(9);
    expect(speedFromCadence(120)).toBeGreaterThan(speedFromCadence(119));
  });

  it('is nothing for a cadence that is not a number above 0', () => {
    expect(speedFromCadence(-10)).toBe(0);
    expect(speedFromCadence(Number.NaN)).toBe(0);
    expect(speedFromCadence(Number.POSITIVE_INFINITY)).toBe(0);
  });
});
