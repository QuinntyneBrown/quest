import { cameraSway } from './camera-sway';

describe('cameraSway', () => {
  it('does not move the camera for a rider who asked for less motion', () => {
    // L2-020 AC1
    for (const angle of [0, 1, Math.PI / 2, 4, 100])
      expect(cameraSway(angle, true)).toEqual({ across: 0, up: 0 });
  });

  it('leans from side to side once a turn of the cranks', () => {
    expect(cameraSway(Math.PI / 2, false).across).toBeGreaterThan(0.05);
    expect(cameraSway((3 * Math.PI) / 2, false).across).toBeLessThan(-0.05);
    expect(cameraSway(0, false).across).toBeCloseTo(0, 9);
    expect(cameraSway(2 * Math.PI, false).across).toBeCloseTo(0, 9);
  });

  it('stays small: under a tenth of a metre across and half that up', () => {
    for (let angle = 0; angle < 20; angle += 0.1) {
      const sway = cameraSway(angle, false);
      expect(Math.abs(sway.across)).toBeLessThan(0.1);
      expect(sway.up).toBeGreaterThanOrEqual(0);
      expect(sway.up).toBeLessThan(0.05);
    }
  });

  it('is still when the cranks are, wherever they stopped', () => {
    expect(cameraSway(1.3, false)).toEqual(cameraSway(1.3, false));
  });

  it('does not move the camera for an angle that is not a number', () => {
    expect(cameraSway(Number.NaN, false)).toEqual({ across: 0, up: 0 });
  });
});
