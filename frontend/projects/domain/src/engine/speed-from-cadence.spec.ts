import { METRES_PER_REVOLUTION, crankTurns, speedFromCadence } from './speed-from-cadence';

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

describe('crankTurns', () => {
  it('advances by the cadence times the time', () => {
    // 90 rpm for 10 seconds is 15 turns, and that is the distance moved at 90 rpm for 10 s.
    expect(crankTurns(speedFromCadence(90) * 10)).toBeCloseTo(15, 9);
    expect(crankTurns(speedFromCadence(60) * 1)).toBeCloseTo(1, 9);
    expect(crankTurns(speedFromCadence(120) * 30)).toBeCloseTo(60, 9);
  });

  it('is nothing before the rider has moved', () => {
    expect(crankTurns(0)).toBe(0);
    expect(crankTurns(-5)).toBe(0);
    expect(crankTurns(Number.NaN)).toBe(0);
  });
});
