import type { ClosedRide } from '@quest/api';
import { bestByRoute, bestOf } from './best-book';

const ride = (
  id: string,
  workEnergyKj: number,
  startedAt: number,
  more: { endedEarly?: boolean; routeId?: string } = {},
): ClosedRide => ({
  id,
  riderId: 'quinn',
  routeId: more.routeId ?? 'pyramid-30',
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
    endedEarly: more.endedEarly ?? false,
    intensity: [],
  },
});

describe('bestOf', () => {
  it('finds no best among no rides', () => {
    expect(bestOf([])).toBeNull();
  });

  it('is the ride with the most work energy', () => {
    // L2-015 AC2
    expect(bestOf([ride('a', 170, 1), ride('b', 180, 2)])?.id).toBe('b');
    expect(bestOf([ride('b', 180, 2), ride('a', 170, 1)])?.id).toBe('b');
  });

  it('is never a ride that ended early, however much work energy it has', () => {
    // L2-015 AC4
    expect(bestOf([ride('a', 170, 1), ride('b', 250, 2, { endedEarly: true })])?.id).toBe('a');
  });

  it('finds no best on a route never ridden to the end', () => {
    // L2-015 AC5
    expect(bestOf([ride('a', 170, 1, { endedEarly: true })])).toBeNull();
  });

  it('gives a tie to the earlier ride, in whatever order the rides come', () => {
    expect(bestOf([ride('late', 180, 5), ride('early', 180, 2)])?.id).toBe('early');
    expect(bestOf([ride('early', 180, 2), ride('late', 180, 5)])?.id).toBe('early');
  });

  it('goes by the output of work segments, not of the whole ride', () => {
    const more = { ...ride('a', 170, 1) };
    const longer = { ...more, summary: { ...more.summary, outputKj: 900 } };
    expect(bestOf([longer, ride('b', 180, 2)])?.id).toBe('b');
  });
});

describe('bestByRoute', () => {
  it('finds the best on each route, and none on a route never finished', () => {
    const bests = bestByRoute([
      ride('a', 170, 1),
      ride('b', 180, 2),
      ride('c', 118, 3, { routeId: 'tabata-ladder-20' }),
      ride('d', 300, 4, { routeId: 'long-climb-45', endedEarly: true }),
    ]);
    expect([...bests.keys()].sort()).toEqual(['pyramid-30', 'tabata-ladder-20']);
    expect(bests.get('pyramid-30')?.id).toBe('b');
    expect(bests.get('tabata-ladder-20')?.id).toBe('c');
  });
});
