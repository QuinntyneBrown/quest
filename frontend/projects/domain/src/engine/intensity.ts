import { signal } from '@angular/core';
import type { RideEngineContract, TimelineEntry } from '@quest/api';
import { Subject, type Subscription } from 'rxjs';

/** The lowest and the highest level of the intensity control, and where every ride starts. */
export const INTENSITY_MIN = 1;
export const INTENSITY_MAX = 10;
export const INTENSITY_START = 5;

/** One change of intensity: the level it was set to and the second of the ride it was made at. */
export interface IntensityChange {
  readonly second: number;
  readonly level: number;
}

/**
 * How the intensity level scales a ride. A work segment's target resistance is the route's
 * value times `1 + 0.1 × (level − 5)`, rounded to the nearest whole level; every other kind
 * keeps the route's value. Level 5 is the route as written. Clamping to the bike's range is the
 * resistance controller's.
 */
export const IntensityScale = {
  factor: (level: number) => 1 + 0.1 * (level - INTENSITY_START),

  target(entry: Pick<TimelineEntry, 'kind' | 'targetResistance'>, level: number): number {
    if (entry.kind !== 'work') return entry.targetResistance;
    // Rounded to 6 places first, so 25 × 1.1 is 27.5 and not the 27.500000000000004 of floats.
    const scaled = Number((entry.targetResistance * IntensityScale.factor(level)).toFixed(6));
    return Math.round(scaled);
  },

  /** The change in words, such as "+20%"; `null` at level 5, which changes nothing. */
  change(level: number): string | null {
    const percent = Math.round((IntensityScale.factor(level) - 1) * 100);
    return percent === 0 ? null : (percent > 0 ? '+' : '−') + Math.abs(percent) + '%';
  },
} as const;

/**
 * The intensity of a ride: the level, from 1 to 10, 5 at every ride start, and the log of its
 * changes for the ride's record. `raise()` and `lower()` do nothing at 10 and at 1.
 */
export class IntensityState {
  private readonly current = signal(INTENSITY_START);
  private readonly changes = signal<readonly IntensityChange[]>([]);
  private readonly changing = new Subject<number>();
  private readonly listening: Subscription;

  readonly level = this.current.asReadonly();
  /** Every change of this ride, in order. */
  readonly log = this.changes.asReadonly();
  /** Each new level as it is set. */
  readonly changed = this.changing.asObservable();

  constructor(private readonly engine: Pick<RideEngineContract, 'elapsed' | 'segmentStarted'>) {
    // A ride's first segment starts at 0:00: every ride begins at level 5 with an empty log.
    this.listening = engine.segmentStarted.subscribe((entry) => {
      if (entry.index !== 0 || engine.elapsed() !== 0) return;
      this.current.set(INTENSITY_START);
      this.changes.set([]);
    });
  }

  raise(): void {
    this.set(this.current() + 1);
  }

  lower(): void {
    this.set(this.current() - 1);
  }

  /** Sets the level; one outside 1 to 10, not whole, or the same as now changes nothing. */
  set(level: number): void {
    if (!Number.isInteger(level) || level < INTENSITY_MIN || level > INTENSITY_MAX) return;
    if (level === this.current()) return;
    this.current.set(level);
    this.changes.update((log) => [...log, { second: this.engine.elapsed(), level }]);
    this.changing.next(level);
  }

  /** Stops following the ride; the state's owner calls it on leaving. */
  dispose(): void {
    this.listening.unsubscribe();
    this.changing.complete();
  }
}
