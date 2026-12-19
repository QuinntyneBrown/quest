import { type Signal, signal } from '@angular/core';
import type {
  Bests,
  RaceState,
  RideEngineContract,
  RideSample,
  RideStore,
  SegmentKind,
} from '@quest/api';
import { type Observable, Subject, type Subscription } from 'rxjs';
import type { PowerMeter, PowerSecond } from '../engine/power-model';
import { WorkEnergyMeter } from '../engine/work-energy-meter';

/**
 * The best ride's work energy after each second of the route, in kJ: index 0 is the start, index
 * `t` is after second `t`. One `Float32Array`, about 14 kB for an hour, so the ride holds a
 * fixed amount however the best was ridden. A second the best has no sample for adds nothing.
 */
export function cumulativeWorkEnergy(
  samples: readonly Pick<RideSample, 't' | 'kind' | 'watts'>[],
  duration: number,
): Float32Array {
  const last = samples.reduce((furthest, sample) => Math.max(furthest, sample.t), duration);
  const perSecond = new Float32Array(last + 1);
  for (const sample of samples)
    if (sample.kind === 'work' && sample.t >= 1) perSecond[sample.t] += sample.watts / 1000;
  for (let t = 1; t <= last; t++) perSecond[t] += perSecond[t - 1];
  return perSecond;
}

/** The gap as the screen shows it, to a tenth of a kJ, so that the words agree with the number. */
const shown = (kj: number) => Math.round(kj * 10) / 10;

/**
 * Says, each second of a ride, whether the rider is ahead of or behind their personal best on
 * the route, and by how much work energy, compared at the same second of the route. Both rides
 * run the same timeline, so the same elapsed second is the same point; a pause stops the
 * elapsed second and so does not move the race. The gap is worked out on work seconds alone, so
 * it holds still through a warm-up, a recovery and a cool-down. With no best it gives the work
 * energy so far.
 */
export class RaceTracker {
  private readonly work = new WorkEnergyMeter();
  private readonly current = signal<RaceState | null>(null);
  private readonly changes = new Subject<'ahead' | 'behind'>();
  private readonly listening: Subscription[];
  /** The best's work energy after each second; `null` with no best, or until it is read. */
  private best: Float32Array | null = null;
  /** Whether the best has been looked for: until then the race is not known. */
  private known = false;
  /** The side last announced, so that each change is said once. */
  private side: 'ahead' | 'behind' | null = null;
  /** Counts the rides, so that a best read for an earlier ride is not used for this one. */
  private ride = 0;

  /** The race now; `null` before a ride, and until the best has been looked for. */
  readonly state: Signal<RaceState | null> = this.current.asReadonly();
  /** Emits when the rider goes ahead of the best or falls behind it, once for each change. */
  readonly changed: Observable<'ahead' | 'behind'> = this.changes.asObservable();

  constructor(
    private readonly engine: Pick<RideEngineContract, 'route' | 'elapsed' | 'segmentStarted'>,
    power: Pick<PowerMeter, 'second'>,
    private readonly bests: Pick<Bests, 'bestFor'>,
    private readonly store: Pick<RideStore, 'samples'>,
    private readonly riderId: Signal<string | null>,
  ) {
    this.listening = [
      // A ride's first segment starts at 0:00.
      engine.segmentStarted.subscribe((entry) => {
        if (entry.index === 0 && engine.elapsed() === 0) void this.start();
      }),
      power.second.subscribe((second) => this.add(second)),
    ];
  }

  /** Stops following the ride; the tracker's owner calls it on leaving. */
  dispose(): void {
    this.listening.forEach((subscription) => subscription.unsubscribe());
    this.listening.length = 0;
    this.changes.complete();
    this.best = null;
  }

  private async start(): Promise<void> {
    const ride = ++this.ride;
    this.work.reset();
    this.best = null;
    this.known = false;
    this.side = null;
    this.current.set(null);
    const riderId = this.riderId();
    const route = this.engine.route();
    let best: Float32Array | null = null;
    try {
      const record = riderId && route ? await this.bests.bestFor(riderId, route.id) : null;
      if (record)
        best = cumulativeWorkEnergy(await this.store.samples(record.id), record.summary.duration);
    } catch {
      // A best that cannot be read is no best to race: the ride shows its work energy.
    }
    if (ride !== this.ride) return;
    this.best = best;
    this.known = true;
    this.compare();
  }

  private add(second: PowerSecond): void {
    this.work.add(second.entry.kind, second.watts);
    if (!this.known) return;
    if (holds(second.entry.kind) && this.current()) return;
    this.compare();
  }

  /** Works the race out for this second of the route. */
  private compare(): void {
    const workKj = this.work.kj;
    const best = this.best;
    if (!best) {
      this.current.set({ state: 'none', gapKj: 0, workKj, bestKj: 0, bestTotalKj: 0 });
      return;
    }
    const bestKj = best[Math.min(this.engine.elapsed(), best.length - 1)];
    const gapKj = workKj - bestKj;
    const gap = shown(gapKj);
    const state = gap > 0 ? 'ahead' : gap < 0 ? 'behind' : 'level';
    this.current.set({ state, gapKj, workKj, bestKj, bestTotalKj: best[best.length - 1] });
    if (state !== 'level' && state !== this.side) {
      this.side = state;
      this.changes.next(state);
    }
  }
}

/** Outside a work segment neither ride adds work energy, so the race holds still. */
const holds = (kind: SegmentKind) => kind !== 'work';
