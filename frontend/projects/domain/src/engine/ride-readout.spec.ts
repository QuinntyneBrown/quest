import type { Route, Segment, SegmentKind } from '@quest/api';
import { rideReadout } from './ride-readout';
import { RouteTimeline } from './route-timeline';

const segment = (kind: SegmentKind, seconds: number, targetResistance: number): Segment => ({
  kind,
  seconds,
  targetResistance,
});
const route: Route = {
  id: 'pyramid',
  name: 'Pyramid',
  description: 'A route for the tests.',
  laps: 3,
  segments: [
    segment('warm-up', 300, 10),
    segment('work', 60, 20),
    segment('recovery', 40, 12),
    segment('cool-down', 300, 8),
  ],
};
const entries = RouteTimeline.of(route).entries;
const at = (elapsed: number) => rideReadout(entries, elapsed);

describe('rideReadout', () => {
  it('has nothing to say before a ride has a timeline', () => {
    expect(rideReadout([], 0)).toBeNull();
  });

  it('gives the current segment, the time left in it and in the ride', () => {
    expect(at(0)).toMatchObject({ segmentLeft: 300, rideLeft: 900, length: 900 });
    expect(at(0)?.entry.kind).toBe('warm-up');
    expect(at(172)).toMatchObject({ segmentLeft: 128, rideLeft: 728 });
    expect(at(300)?.entry).toMatchObject({ kind: 'work', lap: 1 });
    expect(at(300)?.segmentLeft).toBe(60);
  });

  it('gives the share of the segment still to ride, for the draining bar', () => {
    expect(at(300)?.segmentShare).toBe(1);
    expect(at(330)?.segmentShare).toBe(0.5);
    expect(at(359)?.segmentShare).toBeCloseTo(1 / 60);
  });

  it('gives the next segment, and none after the last', () => {
    expect(at(0)?.next).toMatchObject({ kind: 'work', targetResistance: 20, seconds: 60 });
    expect(at(300)?.next).toMatchObject({ kind: 'recovery', targetResistance: 12, seconds: 40 });
    expect(at(700)?.next).toBeNull();
  });

  it.each([
    [0, 'Lap 1 of 3 next'],
    [299, 'Lap 1 of 3 next'],
    [300, 'Lap 1 of 3'],
    [400, 'Lap 2 of 3'],
    [599, 'Lap 3 of 3'],
    [600, 'Cool-down'],
  ])('reads the lap at second %i as "%s"', (elapsed, lap) => {
    expect(at(elapsed)?.lap).toBe(lap);
  });

  it('counts down the last 3 seconds of a segment', () => {
    expect(at(296)?.countdown).toBe(false);
    expect(at(297)?.countdown).toBe(true);
    expect(at(299)?.countdown).toBe(true);
    expect(at(300)?.countdown).toBe(false);
  });

  it('holds the last segment at 0:00 once the ride is over', () => {
    expect(at(900)).toMatchObject({ segmentLeft: 0, rideLeft: 0, segmentShare: 0, next: null });
    expect(at(900)?.entry.kind).toBe('cool-down');
    expect(at(900)?.countdown).toBe(false);
  });

  it('names the warm-up of a route that goes straight into its only lap', () => {
    const oneLap = RouteTimeline.of({ ...route, laps: 1 }).entries;
    expect(rideReadout(oneLap, 0)?.lap).toBe('Lap 1 of 1 next');
    const noWarmUp = RouteTimeline.of({ ...route, segments: route.segments.slice(1) }).entries;
    expect(rideReadout(noWarmUp, 0)?.lap).toBe('Lap 1 of 3');
  });
});
