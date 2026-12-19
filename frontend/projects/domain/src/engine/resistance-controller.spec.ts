import { signal } from '@angular/core';
import {
  BikeLinkError,
  type BleState,
  type ResistanceRange,
  type Route,
  type Segment,
  type SegmentKind,
} from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { IntensityState } from './intensity';
import { ResistanceController, clampToRange, sentTarget } from './resistance-controller';
import { RideEngine } from './ride-engine';

const segment = (kind: SegmentKind, seconds: number, targetResistance: number): Segment => ({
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
const twoLaps = route(2, [
  segment('warm-up', 5, 10),
  segment('work', 3, 24),
  segment('recovery', 2, 12),
  segment('cool-down', 4, 8),
]);

describe('clampToRange', () => {
  const range = { min: 1, max: 32 };
  it.each([
    [12, 12],
    [1, 1],
    [32, 32],
    [40, 32],
    [0, 1],
    [-5, 1],
  ])('keeps %i within 1 to 32 as %i', (level, clamped) => {
    expect(clampToRange(level, range)).toBe(clamped);
  });

  it('clamps to the nearest end of whatever range the bike reports', () => {
    expect(clampToRange(20, { min: 4, max: 16 })).toBe(16);
    expect(clampToRange(2, { min: 4, max: 16 })).toBe(4);
  });
});

describe('ResistanceController', () => {
  let clock: FakeClock;
  let ble: ReturnType<typeof signal<BleState>>;
  let range: ReturnType<typeof signal<ResistanceRange | null>>;
  let sent: { level: number; at: number }[];
  let fails: boolean;
  let engine: RideEngine;
  let controller: ResistanceController;
  let intensity: IntensityState;

  beforeEach(() => {
    clock = new FakeClock();
    ble = signal<BleState>('connected');
    range = signal<ResistanceRange | null>({ min: 1, max: 32 });
    sent = [];
    fails = false;
    engine = new RideEngine(clock, { ble });
    intensity = new IntensityState(engine);
    controller = new ResistanceController(engine, intensity, {
      range,
      setTargetResistance: async (level: number) => {
        if (fails) throw new BikeLinkError('lost');
        sent.push({ level, at: engine.elapsed() });
      },
    });
  });

  it('sends nothing before a ride starts', () => {
    clock.advance(10_000);
    expect(sent).toEqual([]);
  });

  it('sends the target resistance of each segment as it starts, in the same second', () => {
    // L2-009 AC1
    engine.start(twoLaps);
    expect(sent).toEqual([{ level: 10, at: 0 }]);
    clock.advance(5000);
    expect(sent.at(-1)).toEqual({ level: 24, at: 5 });
    clock.advance(3000);
    expect(sent.at(-1)).toEqual({ level: 12, at: 8 });
  });

  it('sends one frame per segment and none between', () => {
    engine.start(twoLaps);
    clock.advance(4999);
    expect(sent).toHaveLength(1);
    clock.advance(1);
    expect(sent).toHaveLength(2);
    clock.advance(2999);
    expect(sent).toHaveLength(2);
  });

  it('clamps a target outside the range of the bike to its nearest end', () => {
    // L2-009 AC2
    engine.start(route(1, [segment('work', 5, 40), segment('recovery', 5, 0)]));
    clock.advance(5000);
    expect(sent.map((frame) => frame.level)).toEqual([32, 1]);
  });

  it('clamps to the range this bike reports', () => {
    range.set({ min: 4, max: 16 });
    engine.start(twoLaps);
    clock.advance(5000);
    expect(sent.map((frame) => frame.level)).toEqual([10, 16]);
  });

  it('sends nothing while the ride is paused', () => {
    // L2-010 AC1
    engine.start(twoLaps);
    clock.advance(4000);
    engine.pause();
    clock.advance(60_000);
    expect(sent).toHaveLength(1);
    engine.resume();
    clock.advance(1000);
    expect(sent.at(-1)).toEqual({ level: 24, at: 5 });
  });

  it('sets the bike to its lowest resistance when the last segment finishes, and nothing after', () => {
    // L2-010 AC2
    engine.start(twoLaps);
    clock.advance(19_000);
    expect(engine.state()).toBe('finished');
    expect(sent.map((frame) => frame.level)).toEqual([10, 24, 12, 24, 12, 8, 1]);
    clock.advance(60_000);
    expect(sent).toHaveLength(7);
  });

  it('sets the bike to its lowest resistance when the ride is ended early, and nothing after', () => {
    engine.start(twoLaps);
    clock.advance(6000);
    engine.end();
    expect(sent.at(-1)?.level).toBe(1);
    const frames = sent.length;
    clock.advance(60_000);
    expect(sent).toHaveLength(frames);
  });

  it('releases to the lowest level of the range this bike reports', () => {
    range.set({ min: 4, max: 16 });
    engine.start(twoLaps);
    engine.end();
    expect(sent.at(-1)?.level).toBe(4);
  });

  it('sends the current target again when the bike comes back', () => {
    // L2-003 AC2
    engine.start(twoLaps);
    clock.advance(6000);
    ble.set('reconnecting');
    engine.sync();
    clock.advance(10_000);
    expect(sent).toHaveLength(2);
    ble.set('connected');
    engine.sync();
    expect(sent.at(-1)).toEqual({ level: 24, at: 6 });
    expect(sent).toHaveLength(3);
  });

  describe('with the intensity control', () => {
    it('scales a work segment by the level, and leaves the others as the route has them', () => {
      // L2-024 AC2, AC3
      engine.start(twoLaps);
      intensity.set(7);
      clock.advance(19_000);
      // warm-up 10, work 24 × 1.2, recovery 12, work, recovery, cool-down 8, release
      expect(sent.map((frame) => frame.level)).toEqual([10, 29, 12, 29, 12, 8, 1]);
    });

    it('sends the new target at once when the level changes during a work segment', () => {
      engine.start(twoLaps);
      clock.advance(6000);
      intensity.raise();
      expect(sent.at(-1)).toEqual({ level: 26, at: 6 });
      intensity.raise();
      expect(sent.at(-1)).toEqual({ level: 29, at: 6 });
    });

    it('sends nothing when the level changes outside a work segment', () => {
      engine.start(twoLaps);
      clock.advance(2000);
      intensity.set(9);
      expect(sent).toHaveLength(1);
      clock.advance(3000);
      // The work segment that follows is scaled: 24 × 1.4 is 33.6, 34, and the bike tops out at 32.
      expect(sent.at(-1)).toEqual({ level: 32, at: 5 });
    });

    it('clamps a scaled target to the range of the bike', () => {
      engine.start(twoLaps);
      clock.advance(6000);
      intensity.set(10);
      expect(sent.at(-1)?.level).toBe(32);
      intensity.set(1);
      expect(sent.at(-1)?.level).toBe(14);
    });

    it('holds a change made while the ride is paused until the ride runs again', () => {
      // L2-010 AC1: nothing is sent while paused
      engine.start(twoLaps);
      clock.advance(6000);
      engine.pause();
      intensity.set(7);
      clock.advance(30_000);
      expect(sent).toHaveLength(2);
      engine.resume();
      clock.advance(1000);
      expect(sent.at(-1)).toEqual({ level: 29, at: 7 });
      expect(sent).toHaveLength(3);
    });

    it('sends the scaled target again when the bike comes back', () => {
      engine.start(twoLaps);
      intensity.set(7);
      clock.advance(6000);
      ble.set('reconnecting');
      engine.sync();
      ble.set('connected');
      engine.sync();
      expect(sent.at(-1)).toEqual({ level: 29, at: 6 });
    });
  });

  it('gives the target that is sent for a segment: scaled, then within the range', () => {
    const work = { kind: 'work', targetResistance: 24 } as const;
    expect(sentTarget(work, 5, { min: 1, max: 32 })).toBe(24);
    expect(sentTarget(work, 10, { min: 1, max: 32 })).toBe(32);
    expect(sentTarget(work, 7, null)).toBe(29);
    expect(sentTarget({ kind: 'recovery', targetResistance: 12 }, 10, { min: 1, max: 32 })).toBe(
      12,
    );
  });

  it('carries on when the bike cannot be written to', async () => {
    fails = true;
    engine.start(twoLaps);
    clock.advance(5000);
    await Promise.resolve();
    fails = false;
    clock.advance(3000);
    expect(sent).toEqual([{ level: 12, at: 8 }]);
  });

  it('sends nothing once it is disposed', () => {
    engine.start(twoLaps);
    controller.dispose();
    clock.advance(19_000);
    expect(sent).toHaveLength(1);
  });
});
