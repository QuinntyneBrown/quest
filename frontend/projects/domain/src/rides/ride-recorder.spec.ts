import { signal } from '@angular/core';
import type {
  BleState,
  ResistanceRange,
  RideRecord,
  RideSample,
  RideStart,
  RideStore,
  RideSummary,
  Route,
  Segment,
  SegmentKind,
} from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { IntensityState } from '../engine/intensity';
import { PowerMeter, estimatePower } from '../engine/power-model';
import { RideEngine } from '../engine/ride-engine';
import { RideRecorder, WINDOW_SECONDS } from './ride-recorder';

const segment = (kind: SegmentKind, seconds: number, targetResistance: number): Segment => ({
  kind,
  seconds,
  targetResistance,
});
const route = (laps: number, segments: Segment[], id = 'test-route'): Route => ({
  id,
  name: 'Test route',
  description: 'A route for the tests.',
  laps,
  segments,
});
/** 5 s warm-up, two laps of 3 s work and 2 s recovery, 4 s cool-down: 19 seconds. */
const twoLaps = route(2, [
  segment('warm-up', 5, 10),
  segment('work', 3, 24),
  segment('recovery', 2, 12),
  segment('cool-down', 4, 8),
]);

/** A ride store that keeps everything in memory and can be told to fail. */
class MemoryRideStore implements RideStore {
  readonly opened: RideStart[] = [];
  readonly appended: RideSample[] = [];
  readonly closed: { id: string; summary: RideSummary }[] = [];
  fails = false;
  private check() {
    if (this.fails) throw new Error('The device is full');
  }
  async open(start: RideStart) {
    this.check();
    this.opened.push(start);
  }
  async append(_rideId: string, sample: RideSample) {
    this.check();
    this.appended.push(sample);
  }
  async close(id: string, summary: RideSummary): Promise<RideRecord> {
    this.check();
    this.closed.push({ id, summary });
    const start = this.opened.find((ride) => ride.id === id) as RideStart;
    return { ...start, status: 'closed', summary };
  }
  async recoverOpen() {
    return [];
  }
  async list() {
    return [];
  }
  async listOnRoute() {
    return [];
  }
  async get() {
    return null;
  }
  async samples() {
    return this.appended;
  }
}

describe('RideRecorder', () => {
  let clock: FakeClock;
  let cadence: ReturnType<typeof signal<number>>;
  let resistance: ReturnType<typeof signal<number | null>>;
  let range: ReturnType<typeof signal<ResistanceRange | null>>;
  let riderId: ReturnType<typeof signal<string | null>>;
  let engine: RideEngine;
  let intensity: IntensityState;
  let store: MemoryRideStore;
  let recorder: RideRecorder;

  /** Waits until everything the recorder has asked the store to write is written. */
  const settle = async () => {
    for (let turn = 0; turn < 5; turn++) await recorder.settled();
  };

  beforeEach(() => {
    clock = new FakeClock(1_000_000);
    cadence = signal(86);
    resistance = signal<number | null>(12);
    range = signal<ResistanceRange | null>({ min: 1, max: 32 });
    riderId = signal<string | null>('quinn');
    engine = new RideEngine(clock, { ble: signal<BleState>('connected') });
    intensity = new IntensityState(engine);
    store = new MemoryRideStore();
    recorder = new RideRecorder(
      engine,
      new PowerMeter(engine, { cadence, resistance }, { watts: estimatePower }),
      intensity,
      { range },
      { riderId, sceneryId: signal<string | null>(null) },
      store,
      clock,
    );
  });

  it('records nothing before a ride starts', async () => {
    clock.advance(10_000);
    await settle();
    expect(store.opened).toEqual([]);
    expect(recorder.window()).toEqual([]);
    expect(recorder.record()).toBeNull();
  });

  it('opens the ride with its rider, its route and its start time', async () => {
    engine.start(twoLaps);
    await settle();
    expect(store.opened).toHaveLength(1);
    expect(store.opened[0]).toMatchObject({
      riderId: 'quinn',
      routeId: 'test-route',
      sceneryId: null,
      startedAt: 1_000_000,
    });
    expect(store.opened[0].id).toBeTruthy();
  });

  it('adds one sample for each second, with every field', async () => {
    // L2-013 AC1
    engine.start(twoLaps);
    clock.advance(6000);
    await settle();
    expect(store.appended).toHaveLength(6);
    expect(store.appended[0]).toEqual({
      t: 1,
      lap: 0,
      segment: 0,
      kind: 'warm-up',
      cadence: 86,
      resistance: 12,
      targetResistance: 10,
      watts: estimatePower(12, 86),
    });
    // The 6th second is the first of the work segment of lap 1.
    expect(store.appended[5]).toMatchObject({
      t: 6,
      lap: 1,
      segment: 1,
      kind: 'work',
      targetResistance: 24,
    });
  });

  it('records the target the bike was sent: scaled by the intensity and within its range', async () => {
    engine.start(twoLaps);
    intensity.set(10);
    clock.advance(6000);
    await settle();
    expect(store.appended[5].targetResistance).toBe(32);
    expect(store.appended[0].targetResistance).toBe(10);
  });

  it('records what the bike reports as it changes', async () => {
    engine.start(twoLaps);
    clock.advance(1000);
    cadence.set(100);
    resistance.set(20);
    clock.advance(1000);
    await settle();
    expect(store.appended[1]).toMatchObject({ cadence: 100, resistance: 20 });
    expect(store.appended[1].watts).toBe(estimatePower(20, 100));
  });

  it('adds no sample while the ride is paused', async () => {
    engine.start(twoLaps);
    clock.advance(3000);
    engine.pause();
    clock.advance(60_000);
    await settle();
    expect(store.appended).toHaveLength(3);
    engine.resume();
    clock.advance(1000);
    await settle();
    expect(store.appended.map((sample) => sample.t)).toEqual([1, 2, 3, 4]);
  });

  it('closes a finished ride with what it came to', async () => {
    // L2-013 AC2
    engine.start(twoLaps);
    intensity.set(6);
    clock.advance(10_000);
    cadence.set(43);
    clock.advance(9000);
    await settle();
    expect(store.closed).toHaveLength(1);
    const { id, summary } = store.closed[0];
    expect(id).toBe(store.opened[0].id);
    const watts = store.appended.map((sample) => sample.watts);
    const total = watts.reduce((sum, value) => sum + value, 0);
    expect(summary.duration).toBe(19);
    expect(summary.lapsFinished).toBe(2);
    expect(summary.averagePower).toBeCloseTo(total / 19, 9);
    expect(summary.maxPower).toBe(Math.max(...watts));
    expect(summary.averageCadence).toBeCloseTo((86 * 10 + 43 * 9) / 19, 9);
    expect(summary.maxCadence).toBe(86);
    expect(summary.outputKj).toBeCloseTo(total / 1000, 9);
    expect(summary.endedEarly).toBe(false);
    expect(summary.intensity).toEqual([{ second: 0, level: 6 }]);
    expect(recorder.record()).toMatchObject({ status: 'closed', summary });
  });

  it('sums the work energy over the seconds of work segments alone', async () => {
    engine.start(twoLaps);
    clock.advance(19_000);
    await settle();
    const work = store.appended
      .filter((sample) => sample.kind === 'work')
      .reduce((sum, sample) => sum + sample.watts, 0);
    expect(store.appended.filter((sample) => sample.kind === 'work')).toHaveLength(6);
    expect(store.closed[0].summary.workEnergyKj).toBeCloseTo(work / 1000, 9);
    expect(store.closed[0].summary.workEnergyKj).toBeLessThan(store.closed[0].summary.outputKj);
  });

  it('closes a ride ended early as ended early, with the laps finished so far', async () => {
    engine.start(twoLaps);
    clock.advance(12_000);
    engine.end();
    await settle();
    expect(store.closed[0].summary).toMatchObject({
      duration: 12,
      lapsFinished: 1,
      endedEarly: true,
    });
  });

  it('closes a ride ended at once with nothing in it', async () => {
    engine.start(twoLaps);
    engine.end();
    await settle();
    expect(store.closed[0].summary).toMatchObject({
      duration: 0,
      lapsFinished: 0,
      averagePower: 0,
      maxPower: 0,
      averageCadence: 0,
      outputKj: 0,
      workEnergyKj: 0,
      endedEarly: true,
    });
  });

  it('keeps the last 60 samples for the screen and no more, however long the ride', async () => {
    // L2-013 AC3: a 60-minute ride
    const hour = route(1, [segment('work', 3600, 20)]);
    engine.start(hour);
    let most = 0;
    for (let minute = 0; minute < 60; minute++) {
      clock.advance(60_000);
      await settle();
      most = Math.max(most, recorder.window().length);
    }
    expect(WINDOW_SECONDS).toBe(60);
    expect(most).toBe(60);
    expect(recorder.window()).toHaveLength(60);
    expect(recorder.window()[0].t).toBe(3541);
    expect(recorder.window()[59].t).toBe(3600);
    expect(store.appended).toHaveLength(3600);
    expect(store.closed[0].summary.duration).toBe(3600);
  });

  it('says so when the device cannot keep the ride, and goes on riding', async () => {
    engine.start(twoLaps);
    clock.advance(2000);
    await settle();
    expect(recorder.failed()).toBe(false);
    store.fails = true;
    clock.advance(1000);
    await settle();
    expect(recorder.failed()).toBe(true);
    expect(engine.state()).toBe('running');
    store.fails = false;
    clock.advance(1000);
    await settle();
    expect(store.appended.map((sample) => sample.t)).toEqual([1, 2, 4]);
  });

  it('records nothing for a ride that has no rider', async () => {
    riderId.set(null);
    engine.start(twoLaps);
    clock.advance(3000);
    await settle();
    expect(store.opened).toEqual([]);
    expect(store.appended).toEqual([]);
  });

  it('starts a new record, with fresh totals, for each ride', async () => {
    engine.start(twoLaps);
    clock.advance(19_000);
    await settle();
    const next = new RideEngine(clock, { ble: signal<BleState>('connected') });
    const again = new RideRecorder(
      next,
      new PowerMeter(next, { cadence, resistance }, { watts: estimatePower }),
      new IntensityState(next),
      { range },
      { riderId, sceneryId: signal<string | null>(null) },
      store,
      clock,
    );
    next.start(route(1, [segment('work', 2, 20)], 'other-route'));
    clock.advance(2000);
    for (let turn = 0; turn < 5; turn++) await again.settled();
    expect(store.opened[1].routeId).toBe('other-route');
    expect(store.opened[1].id).not.toBe(store.opened[0].id);
    expect(store.closed[1].summary.duration).toBe(2);
    expect(again.window()).toHaveLength(2);
  });

  it('marks the ride as being ridden from its start until it is saved', async () => {
    const held: string[] = [];
    const next = new RideEngine(clock, { ble: signal<BleState>('connected') });
    const watched = new RideRecorder(
      next,
      new PowerMeter(next, { cadence, resistance }, { watts: estimatePower }),
      new IntensityState(next),
      { range },
      { riderId, sceneryId: signal<string | null>(null) },
      store,
      clock,
      {
        hold: (id: string) => {
          held.push(id);
          return () => held.splice(held.indexOf(id), 1);
        },
      },
    );
    next.start(twoLaps);
    expect(held).toEqual([store.opened.at(-1)?.id ?? held[0]]);
    expect(held).toHaveLength(1);
    next.end();
    for (let turn = 0; turn < 5; turn++) await watched.settled();
    expect(held).toEqual([]);
  });

  it('records nothing more once it is disposed', async () => {
    engine.start(twoLaps);
    clock.advance(2000);
    recorder.dispose();
    clock.advance(5000);
    await settle();
    expect(store.appended).toHaveLength(2);
  });
});
