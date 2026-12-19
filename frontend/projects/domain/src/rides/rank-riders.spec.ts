import type { ClosedRide } from '@quest/api';
import { ordinal, rankRiders } from './rank-riders';

const best = (riderId: string, workEnergyKj: number, startedAt: number): ClosedRide => ({
  id: 'ride-' + riderId,
  riderId,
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
    endedEarly: false,
    intensity: [],
  },
});
const riders = (ranked: { best: ClosedRide }[]) => ranked.map((entry) => entry.best.riderId);

describe('rankRiders', () => {
  it('ranks nobody when nobody has a best', () => {
    expect(rankRiders([])).toEqual([]);
  });

  it('ranks by work energy, highest first, and numbers the places from 1', () => {
    const ranked = rankRiders([
      best('quinn', 182, 30),
      best('maya', 196.4, 40),
      best('sam', 158.9, 20),
    ]);
    expect(riders(ranked)).toEqual(['maya', 'quinn', 'sam']);
    expect(ranked.map((entry) => entry.place)).toEqual([1, 2, 3]);
  });

  it('ranks riders level on work energy by who set it first', () => {
    // L2-031 AC3
    const ranked = rankRiders([
      best('quinn', 182, 30),
      best('lena', 182, 10),
      best('dev', 182, 20),
    ]);
    expect(riders(ranked)).toEqual(['lena', 'dev', 'quinn']);
    expect(ranked.map((entry) => entry.place)).toEqual([1, 2, 3]);
  });

  it('gives the same order whatever order the bests come in', () => {
    const bests = [best('a', 150, 1), best('b', 150, 1), best('c', 200, 5), best('d', 150, 0)];
    const forwards = riders(rankRiders(bests));
    const backwards = riders(rankRiders([...bests].reverse()));
    expect(forwards).toEqual(['c', 'd', 'a', 'b']);
    expect(backwards).toEqual(forwards);
  });

  it('leaves the bests it was given as they were', () => {
    const bests = [best('quinn', 150, 1), best('maya', 200, 2)];
    rankRiders(bests);
    expect(riders(bests.map((entry) => ({ best: entry })))).toEqual(['quinn', 'maya']);
  });
});

describe('ordinal', () => {
  it('says a place in words', () => {
    expect([1, 2, 3, 4, 10].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '10th']);
    expect([11, 12, 13, 14].map(ordinal)).toEqual(['11th', '12th', '13th', '14th']);
    expect([21, 22, 23, 101, 111, 112].map(ordinal)).toEqual([
      '21st',
      '22nd',
      '23rd',
      '101st',
      '111th',
      '112th',
    ]);
  });
});
