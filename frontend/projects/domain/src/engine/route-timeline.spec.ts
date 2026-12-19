import type { Route, Segment, SegmentKind } from '@quest/api';
import { RouteTimeline } from './route-timeline';

const segment = (kind: SegmentKind, seconds: number, targetResistance = 10): Segment => ({
  kind,
  seconds,
  targetResistance,
});
const route = (laps: number, segments: Segment[]): Route => ({
  id: 'test-route',
  name: 'Test route',
  description: 'A route for the tests.',
  laps,
  segments,
});

describe('RouteTimeline', () => {
  it('gives a 2-lap route whose segments total 600 s a length of 20 minutes', () => {
    // L2-004 AC1
    const timeline = RouteTimeline.of(route(2, [segment('work', 400), segment('recovery', 200)]));
    expect(timeline.length).toBe(1200);
    expect(timeline.length / 60).toBe(20);
  });

  it('runs warm-up, then work and recovery three times, then cool-down', () => {
    // L2-005 AC1
    const timeline = RouteTimeline.of(
      route(3, [
        segment('warm-up', 300, 10),
        segment('work', 60, 24),
        segment('recovery', 40, 12),
        segment('cool-down', 200, 8),
      ]),
    );
    expect(timeline.entries.map((entry) => entry.kind)).toEqual([
      'warm-up',
      'work',
      'recovery',
      'work',
      'recovery',
      'work',
      'recovery',
      'cool-down',
    ]);
    expect(timeline.entries.map((entry) => entry.lap)).toEqual([0, 1, 1, 2, 2, 3, 3, 0]);
    expect(timeline.entries.map((entry) => entry.start)).toEqual([
      0, 300, 360, 400, 460, 500, 560, 600,
    ]);
    expect(timeline.entries.map((entry) => entry.targetResistance)).toEqual([
      10, 24, 12, 24, 12, 24, 12, 8,
    ]);
    expect(timeline.length).toBe(800);
    expect(timeline.laps).toBe(3);
  });

  it('counts the warm-up and the cool-down once, however many laps there are', () => {
    const segments = [segment('warm-up', 300), segment('work', 100), segment('cool-down', 300)];
    expect(RouteTimeline.of(route(1, segments)).length).toBe(700);
    expect(RouteTimeline.of(route(4, segments)).length).toBe(1000);
  });

  it('takes several warm-up and cool-down segments as one start and one end', () => {
    const timeline = RouteTimeline.of(
      route(2, [
        segment('warm-up', 10),
        segment('warm-up', 20),
        segment('work', 30),
        segment('cool-down', 40),
        segment('cool-down', 50),
      ]),
    );
    expect(timeline.entries.map((entry) => [entry.kind, entry.lap, entry.start])).toEqual([
      ['warm-up', 0, 0],
      ['warm-up', 0, 10],
      ['work', 1, 30],
      ['work', 2, 60],
      ['cool-down', 0, 90],
      ['cool-down', 0, 130],
    ]);
  });

  it('expands a route with no warm-up or cool-down into its laps alone', () => {
    const timeline = RouteTimeline.of(route(2, [segment('work', 30), segment('recovery', 30)]));
    expect(timeline.entries.map((entry) => entry.lap)).toEqual([1, 1, 2, 2]);
  });

  it('finds the entry a second of the ride falls in', () => {
    const timeline = RouteTimeline.of(
      route(2, [segment('warm-up', 300), segment('work', 60), segment('cool-down', 100)]),
    );
    expect(timeline.at(0)?.kind).toBe('warm-up');
    expect(timeline.at(299)?.kind).toBe('warm-up');
    expect(timeline.at(300)).toMatchObject({ kind: 'work', lap: 1 });
    expect(timeline.at(360)).toMatchObject({ kind: 'work', lap: 2 });
    expect(timeline.at(519)?.kind).toBe('cool-down');
    expect(timeline.at(520)).toBeNull();
    expect(timeline.at(-1)).toBeNull();
  });

  it('numbers the entries in the order they are ridden', () => {
    const timeline = RouteTimeline.of(route(2, [segment('work', 30), segment('recovery', 30)]));
    expect(timeline.entries.map((entry) => entry.index)).toEqual([0, 1, 2, 3]);
  });

  it('divides the ride into the warm-up, each lap and the cool-down, for the lap ruler', () => {
    const timeline = RouteTimeline.of(
      route(3, [
        segment('warm-up', 300),
        segment('work', 60),
        segment('recovery', 340),
        segment('cool-down', 300),
      ]),
    );
    expect(timeline.parts).toEqual([
      { label: 'Warm-up', start: 0, seconds: 300 },
      { label: 'Lap 1', start: 300, seconds: 400 },
      { label: 'Lap 2', start: 700, seconds: 400 },
      { label: 'Lap 3', start: 1100, seconds: 400 },
      { label: 'Cool-down', start: 1500, seconds: 300 },
    ]);
  });

  it('leaves out of the ruler a warm-up or a cool-down the route does not have', () => {
    const timeline = RouteTimeline.of(route(2, [segment('work', 30), segment('recovery', 30)]));
    expect(timeline.parts.map((part) => part.label)).toEqual(['Lap 1', 'Lap 2']);
  });
});
