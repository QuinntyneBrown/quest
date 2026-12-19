import { signal } from '@angular/core';
import type { BleState, ClosedRide, RideSample, Route, Segment, SegmentKind } from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { PowerMeter } from '../engine/power-model';
import { RideEngine } from '../engine/ride-engine';
import { RaceTracker, cumulativeWorkEnergy } from './race-tracker';

const segment = (kind: SegmentKind, seconds: number): Segment => ({
  kind,
  seconds,
  targetResistance: 10,
});
/** 3 s warm-up, two laps of 4 s work and 2 s recovery, 3 s cool-down: 18 seconds, 8 of work. */
const route: Route = {
  id: 'test-route',
  name: 'Test route',
  description: 'A route for the tests.',
  laps: 2,
  segments: [
    segment('warm-up', 3),
    segment('work', 4),
    segment('recovery', 2),
    segment('cool-down', 3),
  ],
};
const KINDS: SegmentKind[] = [
  ...Array<SegmentKind>(3).fill('warm-up'),
  ...Array<SegmentKind>(4).fill('work'),
  ...Array<SegmentKind>(2).fill('recovery'),
  ...Array<SegmentKind>(4).fill('work'),
  ...Array<SegmentKind>(2).fill('recovery'),
  ...Array<SegmentKind>(3).fill('cool-down'),
];
/** The samples of a ride on the route at this power each second. */
const samplesAt = (watts: (t: number) => number): RideSample[] =>
  KINDS.map((kind, index) => ({
    t: index + 1,
    lap: 0,
    segment: 0,
    kind,
    cadence: 80,
    resistance: 10,
    targetResistance: 10,
    watts: watts(index + 1),
  }));
const record = (id: string): ClosedRide => ({
  id,
  riderId: 'quinn',
  routeId: 'test-route',
  sceneryId: null,
  startedAt: 1,
  status: 'closed',
  summary: {
    duration: 18,
    lapsFinished: 2,
    averagePower: 0,
    maxPower: 0,
    averageCadence: 0,
    maxCadence: 0,
    outputKj: 0,
    workEnergyKj: 0,
    endedEarly: false,
    intensity: [],
  },
});

describe('cumulativeWorkEnergy', () => {
  it('sums the work seconds alone, second by second', () => {
    const best = cumulativeWorkEnergy(
      samplesAt(() => 1000),
      18,
    );
    expect(best).toHaveLength(19);
    expect(Array.from(best.slice(0, 10))).toEqual([0, 0, 0, 0, 1, 2, 3, 4, 4, 4]);
    expect(best[18]).toBe(8);
  });

  it('carries the sum over a second that was not kept', () => {
    const samples = samplesAt(() => 1000).filter((sample) => sample.t !== 5);
    const best = cumulativeWorkEnergy(samples, 18);
    expect(Array.from(best.slice(3, 8))).toEqual([0, 1, 1, 2, 3]);
  });

  it('is as long as the ride, even with no samples', () => {
    expect(Array.from(cumulativeWorkEnergy([], 3))).toEqual([0, 0, 0, 0]);
  });
});

describe('RaceTracker', () => {
  let clock: FakeClock;
  let engine: RideEngine;
  /** The rider's power: the fake model takes it from the cadence, which the meter follows. */
  let watts: ReturnType<typeof signal<number>>;
  let best: RideSample[] | null;
  let riderId: ReturnType<typeof signal<string | null>>;
  let asked: [string, string][];
  let tracker: RaceTracker;
  let changes: string[];

  /** Lets the best be read: the look-up is asynchronous. */
  const settle = async () => {
    for (let turn = 0; turn < 10; turn++) await Promise.resolve();
  };
  const start = async () => {
    engine.start(route);
    await settle();
  };

  beforeEach(() => {
    clock = new FakeClock(0);
    engine = new RideEngine(clock, { ble: signal<BleState>('connected') });
    watts = signal(1000);
    best = samplesAt(() => 1000);
    riderId = signal<string | null>('quinn');
    asked = [];
    const power = new PowerMeter(
      engine,
      { cadence: watts, resistance: signal<number | null>(10) },
      { watts: (_resistance, cadence) => cadence },
    );
    tracker = new RaceTracker(
      engine,
      power,
      {
        bestFor: async (rider, routeId) => {
          asked.push([rider, routeId]);
          return best ? record('best') : null;
        },
      },
      { samples: async () => best ?? [] },
      riderId,
    );
    changes = [];
    tracker.changed.subscribe((change) => changes.push(change));
  });

  it('knows no race before a ride starts', () => {
    expect(tracker.state()).toBeNull();
  });

  it('asks for the best of the rider on the route being ridden', async () => {
    await start();
    expect(asked).toEqual([['quinn', 'test-route']]);
  });

  it('is level at the start, and through the warm-up', async () => {
    await start();
    expect(tracker.state()).toMatchObject({ state: 'level', gapKj: 0, workKj: 0 });
    clock.advance(3000);
    expect(tracker.state()).toMatchObject({ state: 'level', gapKj: 0 });
  });

  it('is ahead, by the gap, when the ride has more work energy at the same second', async () => {
    // L2-016 AC1
    watts.set(1500);
    await start();
    clock.advance(5000);
    expect(tracker.state()?.state).toBe('ahead');
    expect(tracker.state()?.gapKj).toBeCloseTo(1, 6);
    expect(tracker.state()?.workKj).toBeCloseTo(3, 6);
    expect(tracker.state()?.bestKj).toBeCloseTo(2, 6);
    expect(tracker.state()?.bestTotalKj).toBeCloseTo(8, 6);
  });

  it('is behind, by the gap, when the ride has less', async () => {
    // L2-016 AC2
    watts.set(400);
    await start();
    clock.advance(7000);
    expect(tracker.state()?.state).toBe('behind');
    expect(tracker.state()?.gapKj).toBeCloseTo(-2.4, 6);
  });

  it('is level when the gap would show as 0.0 kJ', async () => {
    watts.set(1010);
    await start();
    clock.advance(7000);
    expect(tracker.state()?.gapKj).toBeCloseTo(0.04, 6);
    expect(tracker.state()?.state).toBe('level');
  });

  it('holds the gap still outside work, whatever the rider does', async () => {
    // L2-016 AC3
    watts.set(1500);
    await start();
    clock.advance(7000);
    const atEndOfWork = tracker.state();
    expect(atEndOfWork?.gapKj).toBeCloseTo(2, 6);
    watts.set(5000);
    clock.advance(1000);
    expect(tracker.state()).toBe(atEndOfWork);
    clock.advance(1000);
    expect(tracker.state()).toBe(atEndOfWork);
    // The next work second moves it again.
    clock.advance(1000);
    expect(tracker.state()?.gapKj).toBeCloseTo(6, 6);
  });

  it('does not move while the ride is paused', async () => {
    watts.set(1500);
    await start();
    clock.advance(5000);
    const before = tracker.state();
    engine.pause();
    clock.advance(60_000);
    expect(tracker.state()).toBe(before);
  });

  it('says each change between ahead and behind once', async () => {
    // L2-016 AC4
    watts.set(1500);
    await start();
    clock.advance(5000);
    expect(changes).toEqual(['ahead']);
    clock.advance(2000);
    expect(changes).toEqual(['ahead']);
    // Lap 2: the rider eases right off and the best goes by.
    watts.set(0);
    clock.advance(6000);
    expect(tracker.state()?.state).toBe('behind');
    expect(changes).toEqual(['ahead', 'behind']);
    clock.advance(4000);
    expect(changes).toEqual(['ahead', 'behind']);
  });

  it('says nothing for a moment of being level between ahead and ahead', async () => {
    best = samplesAt((t) => (t === 5 ? 2000 : 1000));
    watts.set(1500);
    await start();
    // After second 4 ahead by 0.5; after 5 level; after 6 ahead by 0.5 again.
    clock.advance(4000);
    expect(tracker.state()?.state).toBe('ahead');
    clock.advance(1000);
    expect(tracker.state()?.state).toBe('level');
    clock.advance(1000);
    expect(tracker.state()?.state).toBe('ahead');
    expect(changes).toEqual(['ahead']);
  });

  it('gives the work energy so far when the route has no best', async () => {
    // L2-016 AC5
    best = null;
    await start();
    expect(tracker.state()).toEqual({
      state: 'none',
      gapKj: 0,
      workKj: 0,
      bestKj: 0,
      bestTotalKj: 0,
    });
    clock.advance(5000);
    expect(tracker.state()?.state).toBe('none');
    expect(tracker.state()?.workKj).toBeCloseTo(2, 6);
    clock.advance(4000);
    expect(tracker.state()?.workKj).toBeCloseTo(4, 6);
    expect(changes).toEqual([]);
  });

  it('counts the work done before the best was read', async () => {
    watts.set(1500);
    engine.start(route);
    clock.advance(5000);
    expect(tracker.state()).toBeNull();
    await settle();
    expect(tracker.state()?.state).toBe('ahead');
    expect(tracker.state()?.gapKj).toBeCloseTo(1, 6);
  });

  it('races nobody when there is no rider, or the best cannot be read', async () => {
    riderId.set(null);
    await start();
    expect(asked).toEqual([]);
    expect(tracker.state()?.state).toBe('none');
  });

  it('holds at the best’s last second when the ride runs on past it', async () => {
    best = samplesAt(() => 1000).slice(0, 5);
    await start();
    clock.advance(7000);
    // The best kept 5 seconds, 2 of them work; the record says it lasted 18.
    expect(tracker.state()?.bestKj).toBeCloseTo(2, 6);
    expect(tracker.state()?.gapKj).toBeCloseTo(2, 6);
  });

  it('follows nothing once it is disposed', async () => {
    watts.set(1500);
    await start();
    clock.advance(4000);
    const before = tracker.state();
    tracker.dispose();
    clock.advance(3000);
    expect(tracker.state()).toBe(before);
  });
});
