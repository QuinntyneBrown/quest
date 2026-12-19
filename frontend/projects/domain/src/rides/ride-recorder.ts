import { type Signal, signal } from '@angular/core';
import type {
  Clock,
  ResistanceRange,
  RideEngineContract,
  RideRecord,
  RideSample,
  RideStore,
  RideSummary,
  TimelineEntry,
} from '@quest/api';
import type { Subscription } from 'rxjs';
import type { IntensityState } from '../engine/intensity';
import type { PowerMeter, PowerSecond } from '../engine/power-model';
import { sentTarget } from '../engine/resistance-controller';
import { WorkEnergyMeter } from '../engine/work-energy-meter';
import { RideLock } from './ride-lock';
import { RingBuffer } from './ring-buffer';

/** How many of the latest samples are kept in memory, for the screen. */
export const WINDOW_SECONDS = 60;

/** Who is riding and through what, read when a ride starts. */
export interface RideContext {
  readonly riderId: Signal<string | null>;
  readonly sceneryId: Signal<string | null>;
}

/** The sums a ride is closed with. They are numbers, so they do not grow with the ride. */
interface Totals {
  seconds: number;
  watts: number;
  maxWatts: number;
  cadence: number;
  maxCadence: number;
}

const noTotals = (): Totals => ({
  seconds: 0,
  watts: 0,
  maxWatts: 0,
  cadence: 0,
  maxCadence: 0,
});

/**
 * Records a ride. When it starts it opens the record; each second it writes one sample to the
 * store, in a transaction of its own, and folds it into running totals; when the ride ends it
 * closes the record with what the ride came to. In memory it holds the totals and a window of
 * the last 60 samples and nothing more, so a ride of any length costs the same. A write that
 * fails is reported on `failed` and the ride goes on.
 */
export class RideRecorder {
  private readonly latest = new RingBuffer<RideSample>(WINDOW_SECONDS);
  private readonly shown = signal<readonly RideSample[]>([]);
  private readonly saved = signal<RideRecord | null>(null);
  private readonly failing = signal(false);
  private readonly listening: Subscription[];
  private totals = noTotals();
  private readonly work = new WorkEnergyMeter();
  /** The ride being recorded; `null` when there is none, or it has no rider. */
  private rideId: string | null = null;
  /** The writes still to be made, in order: the record is opened before its first sample. */
  private queue: Promise<void> = Promise.resolve();
  /** Lets go of the lock that marks the ride as being ridden. */
  private release: () => void = () => undefined;

  /** The last 60 samples, oldest first. */
  readonly window = this.shown.asReadonly();
  /** The ride's record once it has ended and been saved; `null` until then. */
  readonly record = this.saved.asReadonly();
  /** Whether a write to the device has failed during this ride. */
  readonly failed = this.failing.asReadonly();

  constructor(
    private readonly engine: Pick<
      RideEngineContract,
      'route' | 'elapsed' | 'entries' | 'segmentStarted' | 'ended'
    >,
    power: Pick<PowerMeter, 'second'>,
    private readonly intensity: Pick<IntensityState, 'level' | 'log'>,
    private readonly link: { readonly range: Signal<ResistanceRange | null> },
    private readonly context: RideContext,
    private readonly store: RideStore,
    private readonly clock: Clock,
    private readonly lock: Pick<RideLock, 'hold'> = new RideLock(),
  ) {
    this.listening = [
      // A ride's first segment starts at 0:00.
      engine.segmentStarted.subscribe((entry) => {
        if (entry.index === 0 && engine.elapsed() === 0) this.start();
      }),
      power.second.subscribe((second) => this.add(second)),
      engine.ended.subscribe((state) => this.end(state === 'ended-early')),
    ];
  }

  /** Resolves once every write asked for so far has been made, or has failed. */
  settled(): Promise<void> {
    return this.queue;
  }

  /** Stops following the ride; the recorder's owner calls it on leaving. */
  dispose(): void {
    this.listening.forEach((subscription) => subscription.unsubscribe());
    this.listening.length = 0;
    this.release();
  }

  private start(): void {
    this.totals = noTotals();
    this.work.reset();
    this.latest.clear();
    this.shown.set([]);
    this.saved.set(null);
    this.failing.set(false);
    const riderId = this.context.riderId();
    const route = this.engine.route();
    this.rideId = riderId && route ? crypto.randomUUID() : null;
    if (!this.rideId || !riderId || !route) return;
    const start = {
      id: this.rideId,
      riderId,
      routeId: route.id,
      sceneryId: this.context.sceneryId(),
      startedAt: this.clock.now(),
    };
    // While the ride is ridden it holds a lock, so that no tab takes it for a ride cut short.
    this.release();
    this.release = this.lock.hold(this.rideId);
    this.write(() => this.store.open(start));
  }

  private add(second: PowerSecond): void {
    const rideId = this.rideId;
    if (!rideId) return;
    const sample: RideSample = {
      t: second.elapsed,
      lap: second.entry.lap,
      segment: second.entry.index,
      kind: second.entry.kind,
      cadence: second.cadence,
      resistance: second.resistance,
      targetResistance: sentTarget(second.entry, this.intensity.level(), this.link.range()),
      watts: second.watts,
    };
    const totals = this.totals;
    totals.seconds++;
    totals.watts += sample.watts;
    totals.maxWatts = Math.max(totals.maxWatts, sample.watts);
    totals.cadence += sample.cadence;
    totals.maxCadence = Math.max(totals.maxCadence, sample.cadence);
    this.work.add(sample.kind, sample.watts);
    this.latest.push(sample);
    this.shown.set(this.latest.toArray());
    this.write(() => this.store.append(rideId, sample));
  }

  private end(endedEarly: boolean): void {
    const rideId = this.rideId;
    if (!rideId) return;
    this.rideId = null;
    const { seconds, watts, maxWatts, cadence, maxCadence } = this.totals;
    const summary: RideSummary = {
      duration: this.engine.elapsed(),
      lapsFinished: lapsFinished(this.engine.entries(), this.engine.elapsed()),
      averagePower: seconds ? watts / seconds : 0,
      maxPower: maxWatts,
      averageCadence: seconds ? cadence / seconds : 0,
      maxCadence,
      // A watt for a second is a joule.
      outputKj: watts / 1000,
      workEnergyKj: this.work.kj,
      endedEarly,
      intensity: this.intensity.log(),
    };
    this.write(async () => this.saved.set(await this.store.close(rideId, summary)));
    this.write(async () => this.release());
  }

  /** Queues a write behind those already waiting. One that fails does not stop the next. */
  private write(work: () => Promise<void>): void {
    this.queue = this.queue.then(work).catch(() => this.failing.set(true));
  }
}

/** How many laps of the ride were ridden to their end by this second. */
function lapsFinished(entries: readonly TimelineEntry[], elapsed: number): number {
  const ends = new Map<number, number>();
  for (const entry of entries)
    if (entry.lap > 0)
      ends.set(entry.lap, Math.max(ends.get(entry.lap) ?? 0, entry.start + entry.seconds));
  return [...ends.values()].filter((end) => end <= elapsed).length;
}
