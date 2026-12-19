import { rideProgress } from './ride-progress';

describe('rideProgress', () => {
  it('is at the start before the rider has moved', () => {
    expect(rideProgress(0, 1000)).toEqual({ lap: 0, along: 0, share: 0 });
  });

  it('gives how far round the loop the rider is', () => {
    expect(rideProgress(250, 1000)).toEqual({ lap: 0, along: 250, share: 0.25 });
    expect(rideProgress(999, 1000).share).toBeCloseTo(0.999, 9);
  });

  it('starts the ridden part again each time the loop is ridden round', () => {
    // L2-033 AC2
    expect(rideProgress(1000, 1000)).toEqual({ lap: 1, along: 0, share: 0 });
    expect(rideProgress(1100, 1000)).toEqual({ lap: 1, along: 100, share: 0.1 });
    expect(rideProgress(51_250, 1000)).toEqual({ lap: 51, along: 250, share: 0.25 });
  });

  it('never gives a share of the loop outside 0 to 1', () => {
    for (let distance = 0; distance < 5000; distance += 37) {
      const { share } = rideProgress(distance, 973.4);
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThan(1);
    }
  });

  it('is at the start for a distance or a loop that makes no sense', () => {
    for (const [distance, length] of [
      [-5, 1000],
      [Number.NaN, 1000],
      [100, 0],
      [100, Number.NaN],
    ])
      expect(rideProgress(distance, length)).toEqual({ lap: 0, along: 0, share: 0 });
  });
});
