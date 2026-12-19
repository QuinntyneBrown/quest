import type { Route, Segment, SegmentKind } from '@quest/api';
import { routeSummary } from './route-summary';

const segment = (kind: SegmentKind, seconds: number): Segment => ({
  kind,
  seconds,
  targetResistance: 10,
});
const route = (laps: number, segments: Segment[]): Route => ({
  id: 'pyramid-30',
  name: 'Pyramid 30',
  description: 'Short, long, short.',
  laps,
  segments,
});
const pyramid = route(3, [
  segment('warm-up', 300),
  segment('work', 60),
  segment('recovery', 60),
  segment('work', 120),
  segment('recovery', 60),
  segment('work', 60),
  segment('recovery', 40),
  segment('cool-down', 300),
]);

describe('routeSummary', () => {
  it('gives the minutes, the laps and the work segments of the whole ride', () => {
    expect(routeSummary(pyramid)).toMatchObject({ minutes: 30, laps: 3, workSegments: 9 });
  });

  it('says in words what the profile draws', () => {
    expect(routeSummary(pyramid).profile).toBe(
      'Pyramid 30: warm-up, then 3 laps of 6 segments, then cool-down',
    );
  });

  it.each([
    [route(1, [segment('work', 60)]), 'Pyramid 30: 1 lap of 1 segment'],
    [
      route(2, [segment('warm-up', 60), segment('work', 60)]),
      'Pyramid 30: warm-up, then 2 laps of 1 segment',
    ],
    [
      route(2, [segment('work', 60), segment('recovery', 60), segment('cool-down', 60)]),
      'Pyramid 30: 2 laps of 2 segments, then cool-down',
    ],
  ])('words a route without a warm-up or a cool-down, and singulars', (given, words) => {
    expect(routeSummary(given).profile).toBe(words);
  });

  it('rounds the length to whole minutes', () => {
    expect(routeSummary(route(1, [segment('work', 89)])).minutes).toBe(1);
    expect(routeSummary(route(1, [segment('work', 90)])).minutes).toBe(2);
  });

  it('gives the lowest and the highest target resistance of the route', () => {
    const climbing = route(1, [
      { kind: 'warm-up', seconds: 60, targetResistance: 8 },
      { kind: 'work', seconds: 60, targetResistance: 24 },
      { kind: 'recovery', seconds: 60, targetResistance: 12 },
    ]);
    expect(routeSummary(climbing)).toMatchObject({ lowest: 8, highest: 24 });
  });
});
