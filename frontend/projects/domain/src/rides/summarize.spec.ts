import type { ClosedRide } from '@quest/api';
import { summarize } from './summarize';

const ride = (
  id: string,
  workEnergyKj: number,
  startedAt: number,
  endedEarly = false,
): ClosedRide => ({
  id,
  riderId: 'quinn',
  routeId: 'pyramid-30',
  sceneryId: null,
  startedAt,
  status: 'closed',
  summary: {
    duration: 1800,
    lapsFinished: 3,
    averagePower: 160,
    maxPower: 300,
    averageCadence: 85,
    maxCadence: 100,
    outputKj: workEnergyKj + 100,
    workEnergyKj,
    endedEarly,
    intensity: [],
  },
});

describe('summarize', () => {
  it('is a first ride when no ride before it was ridden to the end', () => {
    const first = ride('a', 120, 10);
    expect(summarize(first, [first])).toMatchObject({ outcome: 'first-ride', isBest: true });
    expect(summarize(first, [])).toMatchObject({ outcome: 'first-ride', isBest: true });
    const afterEarly = ride('b', 120, 20);
    expect(summarize(afterEarly, [ride('a', 150, 10, true), afterEarly]).outcome).toBe(
      'first-ride',
    );
  });

  it('is a new best, with the margin, when it beats the best there was', () => {
    // L2-015 AC3
    const previous = ride('a', 182, 10);
    const better = ride('b', 188.4, 20);
    const result = summarize(better, [previous, better]);
    expect(result).toMatchObject({ outcome: 'new-best', previous, isBest: true, best: better });
    expect(result.outcome === 'new-best' && result.marginKj).toBeCloseTo(6.4, 9);
  });

  it('is off the best, with the gap, when it does not', () => {
    const previous = ride('a', 182, 10);
    const worse = ride('b', 179.1, 20);
    const result = summarize(worse, [previous, worse]);
    expect(result).toMatchObject({ outcome: 'off-best', previous, isBest: false, best: previous });
    expect(result.outcome === 'off-best' && result.gapKj).toBeCloseTo(2.9, 9);
  });

  it('is off the best by nothing when it only matches it', () => {
    const previous = ride('a', 182, 10);
    const same = ride('b', 182, 20);
    expect(summarize(same, [previous, same])).toMatchObject({
      outcome: 'off-best',
      gapKj: 0,
      isBest: false,
    });
  });

  it('is ended early whatever its work energy, and never the best', () => {
    const early = ride('b', 250, 20, true);
    const previous = ride('a', 182, 10);
    expect(summarize(early, [previous, early])).toEqual({
      outcome: 'ended-early',
      isBest: false,
      best: previous,
    });
    expect(summarize(early, [early])).toEqual({
      outcome: 'ended-early',
      isBest: false,
      best: null,
    });
  });

  it('judges a past ride against the rides before it, and says whether it is still the best', () => {
    const first = ride('a', 170, 10);
    const second = ride('b', 180, 20);
    const third = ride('c', 190, 30);
    const all = [third, first, second];
    expect(summarize(second, all)).toMatchObject({
      outcome: 'new-best',
      previous: first,
      isBest: false,
      best: third,
    });
    expect(summarize(first, all)).toMatchObject({ outcome: 'first-ride', isBest: false });
    expect(summarize(third, all)).toMatchObject({
      outcome: 'new-best',
      previous: second,
      isBest: true,
    });
  });
});
