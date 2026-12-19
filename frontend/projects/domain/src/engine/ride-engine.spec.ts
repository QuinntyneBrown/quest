import { signal } from '@angular/core';
import {
  type BleState,
  RideEngineError,
  type RideSecond,
  type Route,
  type Segment,
  type SegmentKind,
  type TimelineEntry,
} from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { RideEngine } from './ride-engine';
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
/** Warm-up, work, recovery, cool-down over 3 laps: the route of L2-005 AC1. */
const threeLaps = route(3, [
  segment('warm-up', 5, 10),
  segment('work', 3, 24),
  segment('recovery', 2, 12),
  segment('cool-down', 4, 8),
]);

describe('RideEngine', () => {
  let clock: FakeClock;
  let ble: ReturnType<typeof signal<BleState>>;
  let engine: RideEngine;
  let started: { kind: SegmentKind; lap: number; at: number }[];
  let seconds: RideSecond[];

  const refusal = (attempt: () => void) => {
    try {
      attempt();
      return null;
    } catch (error) {
      return error instanceof RideEngineError ? error.code : error;
    }
  };

  beforeEach(() => {
    clock = new FakeClock();
    ble = signal<BleState>('connected');
    engine = new RideEngine(clock, { ble });
    started = [];
    seconds = [];
    engine.segmentStarted.subscribe((entry: TimelineEntry) =>
      started.push({ kind: entry.kind, lap: entry.lap, at: engine.elapsed() }),
    );
    engine.second.subscribe((second) => seconds.push(second));
  });

  it('is ready, at 0:00, with no segment, before a ride starts', () => {
    expect(engine.state()).toBe('ready');
    expect(engine.elapsed()).toBe(0);
    expect(engine.entry()).toBeNull();
    expect(engine.entries()).toEqual([]);
    expect(engine.length()).toBe(0);
    clock.advance(10_000);
    expect(engine.elapsed()).toBe(0);
    expect(clock.pending).toBe(0);
  });

  it('starts the clock at 0:00 with the first segment', () => {
    // L2-011 AC1
    engine.start(threeLaps);
    expect(engine.state()).toBe('running');
    expect(engine.elapsed()).toBe(0);
    expect(engine.entry()).toMatchObject({ kind: 'warm-up', start: 0, lap: 0 });
    expect(engine.length()).toBe(24);
    expect(engine.entries()).toEqual(RouteTimeline.of(threeLaps).entries);
    expect(started).toEqual([{ kind: 'warm-up', lap: 0, at: 0 }]);
    expect(seconds).toEqual([]);
  });

  it('refuses to start while the bike is not connected', () => {
    for (const state of ['disconnected', 'connecting', 'reconnecting'] as const) {
      ble.set(state);
      expect(refusal(() => engine.start(threeLaps))).toBe('not-connected');
    }
    expect(engine.state()).toBe('ready');
    expect(started).toEqual([]);
    expect(clock.pending).toBe(0);
  });

  it('refuses to start a second ride on top of the first', () => {
    engine.start(threeLaps);
    clock.advance(3000);
    expect(refusal(() => engine.start(threeLaps))).toBe('already-started');
    expect(engine.elapsed()).toBe(3);
    expect(clock.pending).toBe(1);
  });

  it('counts one second for each second on the clock', () => {
    engine.start(threeLaps);
    clock.advance(999);
    expect(engine.elapsed()).toBe(0);
    clock.advance(1);
    expect(engine.elapsed()).toBe(1);
    clock.advance(3000);
    expect(engine.elapsed()).toBe(4);
  });

  it('starts each segment at its second, in order: warm-up, three laps, cool-down, then finishes', () => {
    // L2-005 AC1, at run time
    engine.start(threeLaps);
    clock.advance(60_000);
    expect(started).toEqual([
      { kind: 'warm-up', lap: 0, at: 0 },
      { kind: 'work', lap: 1, at: 5 },
      { kind: 'recovery', lap: 1, at: 8 },
      { kind: 'work', lap: 2, at: 10 },
      { kind: 'recovery', lap: 2, at: 13 },
      { kind: 'work', lap: 3, at: 15 },
      { kind: 'recovery', lap: 3, at: 18 },
      { kind: 'cool-down', lap: 0, at: 20 },
    ]);
    expect(started.map((entry) => entry.at)).toEqual(
      RouteTimeline.of(threeLaps).entries.map((entry) => entry.start),
    );
    expect(engine.state()).toBe('finished');
    expect(engine.elapsed()).toBe(24);
    expect(clock.pending).toBe(0);
  });

  it('reports each second once, with the segment it was ridden in', () => {
    engine.start(threeLaps);
    clock.advance(60_000);
    expect(seconds).toHaveLength(24);
    expect(seconds.map((second) => second.elapsed)).toEqual(
      Array.from({ length: 24 }, (_, index) => index + 1),
    );
    // The 5th second is the last of the warm-up; the 6th is the first of the work segment.
    expect(seconds[4].entry.kind).toBe('warm-up');
    expect(seconds[5].entry).toMatchObject({ kind: 'work', lap: 1 });
    expect(seconds[23].entry.kind).toBe('cool-down');
  });

  it('reports a second before the segment that starts at its end', () => {
    const order: string[] = [];
    engine.second.subscribe((second) => order.push('second ' + second.elapsed));
    engine.segmentStarted.subscribe((entry) => order.push('start ' + entry.kind));
    engine.start(threeLaps);
    clock.advance(5000);
    expect(order).toEqual([
      'start warm-up',
      'second 1',
      'second 2',
      'second 3',
      'second 4',
      'second 5',
      'start work',
    ]);
  });

  it('keeps the last segment on show once the ride has finished', () => {
    engine.start(threeLaps);
    clock.advance(24_000);
    expect(engine.state()).toBe('finished');
    expect(engine.entry()?.kind).toBe('cool-down');
  });

  it('stops the clock and the segments on pause, and resumes both from where they stopped', () => {
    // L2-011 AC2
    engine.start(threeLaps);
    clock.advance(6500);
    engine.pause();
    expect(engine.state()).toBe('paused');
    clock.advance(60_000);
    expect(engine.elapsed()).toBe(6);
    expect(engine.entry()).toMatchObject({ kind: 'work', lap: 1 });
    expect(started).toHaveLength(2);
    expect(clock.pending).toBe(0);

    engine.resume();
    expect(engine.state()).toBe('running');
    clock.advance(2000);
    expect(engine.elapsed()).toBe(8);
    expect(started.at(-1)).toEqual({ kind: 'recovery', lap: 1, at: 8 });
  });

  it('ignores a pause or a resume that does not apply', () => {
    engine.pause();
    engine.resume();
    expect(engine.state()).toBe('ready');
    engine.start(threeLaps);
    engine.resume();
    expect(clock.pending).toBe(1);
    engine.pause();
    engine.pause();
    expect(engine.state()).toBe('paused');
    clock.advance(24_000);
    engine.resume();
    clock.advance(24_000);
    engine.resume();
    engine.pause();
    expect(engine.state()).toBe('finished');
  });

  it('ends early: the clock stops where it was', () => {
    engine.start(threeLaps);
    clock.advance(7000);
    engine.end();
    expect(engine.state()).toBe('ended-early');
    clock.advance(60_000);
    expect(engine.elapsed()).toBe(7);
    expect(clock.pending).toBe(0);
  });

  it('ends early from a pause too, and not once it has finished', () => {
    engine.start(threeLaps);
    clock.advance(7000);
    engine.pause();
    engine.end();
    expect(engine.state()).toBe('ended-early');

    const other = new RideEngine(clock, { ble });
    other.start(threeLaps);
    clock.advance(24_000);
    other.end();
    expect(other.state()).toBe('finished');
  });

  it('says once how the ride ended: finished, or ended early', () => {
    const ended: string[] = [];
    engine.ended.subscribe((state) => ended.push(state));
    engine.start(threeLaps);
    clock.advance(23_000);
    expect(ended).toEqual([]);
    clock.advance(1000);
    expect(ended).toEqual(['finished']);
    engine.end();
    expect(ended).toEqual(['finished']);

    const other = new RideEngine(clock, { ble });
    const early: string[] = [];
    other.ended.subscribe((state) => early.push(state));
    other.start(threeLaps);
    other.end();
    other.end();
    expect(early).toEqual(['ended-early']);
  });

  describe('when the bike drops', () => {
    let reconnected: number;
    beforeEach(() => {
      reconnected = 0;
      engine.reconnected.subscribe(() => reconnected++);
      engine.start(threeLaps);
      clock.advance(6000);
    });

    it('pauses the clock as soon as it is told, and by its next second at the latest', () => {
      // L2-003 AC1
      ble.set('reconnecting');
      engine.sync();
      expect(engine.state()).toBe('reconnecting');
      clock.advance(30_000);
      expect(engine.elapsed()).toBe(6);

      const other = new RideEngine(clock, { ble });
      ble.set('connected');
      other.start(threeLaps);
      clock.advance(2000);
      ble.set('reconnecting');
      clock.advance(5000);
      expect(other.state()).toBe('reconnecting');
      expect(other.elapsed()).toBe(2);
    });

    it('starts no segment and reports no second while it waits', () => {
      ble.set('reconnecting');
      engine.sync();
      const segments = started.length;
      const reported = seconds.length;
      clock.advance(30_000);
      expect(started).toHaveLength(segments);
      expect(seconds).toHaveLength(reported);
    });

    it('says the bike is back, counts down 3 seconds, then resumes from where it paused', () => {
      // L2-003 AC2
      ble.set('reconnecting');
      engine.sync();
      clock.advance(20_000);
      ble.set('connected');
      engine.sync();
      expect(reconnected).toBe(1);
      expect(engine.state()).toBe('reconnecting');
      expect(engine.resumeIn()).toBe(3);
      clock.advance(1000);
      expect(engine.resumeIn()).toBe(2);
      clock.advance(1000);
      expect(engine.resumeIn()).toBe(1);
      expect(engine.elapsed()).toBe(6);
      clock.advance(1000);
      expect(engine.state()).toBe('running');
      expect(engine.resumeIn()).toBeNull();
      expect(engine.elapsed()).toBe(6);
      clock.advance(2000);
      expect(engine.elapsed()).toBe(8);
      expect(started.at(-1)).toEqual({ kind: 'recovery', lap: 1, at: 8 });
    });

    it('goes on waiting if the bike drops again during the countdown', () => {
      ble.set('reconnecting');
      engine.sync();
      ble.set('connected');
      engine.sync();
      clock.advance(1000);
      ble.set('reconnecting');
      engine.sync();
      expect(engine.resumeIn()).toBeNull();
      clock.advance(10_000);
      expect(engine.state()).toBe('reconnecting');
      ble.set('connected');
      engine.sync();
      expect(reconnected).toBe(2);
      clock.advance(3000);
      expect(engine.state()).toBe('running');
    });

    it('waits on, with the clock stopped, once the link has given up', () => {
      // L2-003 AC3: the rider can try again or end the ride
      ble.set('reconnecting');
      engine.sync();
      ble.set('disconnected');
      engine.sync();
      clock.advance(120_000);
      expect(engine.state()).toBe('reconnecting');
      expect(engine.elapsed()).toBe(6);
      engine.end();
      expect(engine.state()).toBe('ended-early');
      expect(clock.pending).toBe(0);
    });

    it('leaves a paused ride paused, and waits for the bike when it is resumed without one', () => {
      engine.pause();
      ble.set('reconnecting');
      engine.sync();
      expect(engine.state()).toBe('paused');
      engine.resume();
      expect(engine.state()).toBe('reconnecting');
      expect(reconnected).toBe(0);
    });
  });

  it('releases its timer and its listeners when it is disposed', () => {
    engine.start(threeLaps);
    clock.advance(2000);
    engine.dispose();
    clock.advance(60_000);
    expect(clock.pending).toBe(0);
    expect(seconds).toHaveLength(2);
    expect(engine.elapsed()).toBe(2);
  });
});
