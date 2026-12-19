import { signal } from '@angular/core';
import type { BleState, Route, Segment, SegmentKind, TimelineEntry } from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { INTENSITY_START, IntensityScale, IntensityState } from './intensity';
import { RideEngine } from './ride-engine';

const entry = (kind: SegmentKind, targetResistance: number): TimelineEntry => ({
  index: 1,
  start: 0,
  seconds: 60,
  kind,
  targetResistance,
  lap: 1,
});
const segment = (kind: SegmentKind, seconds: number, targetResistance: number): Segment => ({
  kind,
  seconds,
  targetResistance,
});
const route: Route = {
  id: 'test-route',
  name: 'Test route',
  description: 'A route for the tests.',
  laps: 2,
  segments: [segment('warm-up', 5, 10), segment('work', 5, 20), segment('recovery', 5, 12)],
};

describe('IntensityScale', () => {
  it.each([
    [1, 0.6],
    [2, 0.7],
    [3, 0.8],
    [4, 0.9],
    [5, 1],
    [6, 1.1],
    [7, 1.2],
    [8, 1.3],
    [9, 1.4],
    [10, 1.5],
  ])('scales by %f at level %i', (level, factor) => {
    expect(IntensityScale.factor(level)).toBeCloseTo(factor, 10);
  });

  it('gives the route as written at level 5', () => {
    expect(IntensityScale.target(entry('work', 20), 5)).toBe(20);
  });

  it('scales a work segment and rounds to the nearest whole level', () => {
    expect(IntensityScale.target(entry('work', 20), 7)).toBe(24);
    expect(IntensityScale.target(entry('work', 22), 6)).toBe(24);
    expect(IntensityScale.target(entry('work', 25), 6)).toBe(28);
    expect(IntensityScale.target(entry('work', 24), 10)).toBe(36);
    expect(IntensityScale.target(entry('work', 20), 1)).toBe(12);
  });

  it.each(['warm-up', 'recovery', 'cool-down'] as const)(
    'leaves a %s segment at the route’s value',
    (kind) => {
      expect(IntensityScale.target(entry(kind, 12), 10)).toBe(12);
      expect(IntensityScale.target(entry(kind, 12), 1)).toBe(12);
    },
  );

  it('says the change in words, for the rider', () => {
    expect(IntensityScale.change(7)).toBe('+20%');
    expect(IntensityScale.change(3)).toBe('−20%');
    expect(IntensityScale.change(5)).toBeNull();
  });
});

describe('IntensityState', () => {
  let clock: FakeClock;
  let engine: RideEngine;
  let intensity: IntensityState;
  let changes: number;
  beforeEach(() => {
    clock = new FakeClock();
    engine = new RideEngine(clock, { ble: signal<BleState>('connected') });
    intensity = new IntensityState(engine);
    changes = 0;
    intensity.changed.subscribe(() => changes++);
  });

  it('starts at level 5', () => {
    expect(INTENSITY_START).toBe(5);
    expect(intensity.level()).toBe(5);
    expect(intensity.log()).toEqual([]);
  });

  it('raises and lowers one level at a time', () => {
    intensity.raise();
    intensity.raise();
    expect(intensity.level()).toBe(7);
    intensity.lower();
    expect(intensity.level()).toBe(6);
    expect(changes).toBe(3);
  });

  it('does not move past 10 or below 1', () => {
    intensity.set(10);
    intensity.raise();
    expect(intensity.level()).toBe(10);
    intensity.set(1);
    intensity.lower();
    expect(intensity.level()).toBe(1);
    intensity.set(11);
    intensity.set(0);
    intensity.set(2.5);
    expect(intensity.level()).toBe(1);
    expect(changes).toBe(2);
  });

  it('does not count setting the level it is already at as a change', () => {
    intensity.set(5);
    expect(changes).toBe(0);
    expect(intensity.log()).toEqual([]);
  });

  it('logs every change with the second of the ride it was made at', () => {
    // L2-025 AC2
    engine.start(route);
    clock.advance(7000);
    intensity.raise();
    intensity.raise();
    clock.advance(4000);
    intensity.lower();
    expect(intensity.log()).toEqual([
      { second: 7, level: 6 },
      { second: 7, level: 7 },
      { second: 11, level: 6 },
    ]);
  });

  it('starts every ride at level 5, with an empty log', () => {
    engine.start(route);
    intensity.set(8);
    engine.end();
    const next = new RideEngine(clock, { ble: signal<BleState>('connected') });
    const again = new IntensityState(next);
    again.set(8);
    next.start(route);
    expect(again.level()).toBe(5);
    expect(again.log()).toEqual([]);
  });

  it('stops following the ride when it is disposed', () => {
    intensity.set(8);
    intensity.dispose();
    engine.start(route);
    expect(intensity.level()).toBe(8);
  });
});
