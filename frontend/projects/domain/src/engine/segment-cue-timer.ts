import { signal } from '@angular/core';
import type { Clock, RideEngineContract, TimelineEntry } from '@quest/api';
import type { Subscription } from 'rxjs';

/** How long the cue is over the scene before it settles into the segment panel. */
const CUE_MS = 2000;

/**
 * The state of the segment change cue: the segment that has just started, for 2 seconds on the
 * clock, and nothing between changes. It follows the ride from its start, so the first segment
 * is cued too. It holds a timer only while a cue is shown.
 */
export class SegmentCueTimer {
  private readonly shown = signal<TimelineEntry | null>(null);
  private readonly listening: Subscription;
  private settle: (() => void) | null = null;

  /** The segment being cued; `null` once it has settled. */
  readonly cue = this.shown.asReadonly();

  constructor(
    private readonly clock: Clock,
    engine: Pick<RideEngineContract, 'segmentStarted'>,
  ) {
    this.listening = engine.segmentStarted.subscribe((entry) => this.show(entry));
  }

  /** Stops following the ride; the timer's owner calls it on leaving. */
  dispose(): void {
    this.listening.unsubscribe();
    this.clear();
  }

  private show(entry: TimelineEntry): void {
    this.clear();
    this.shown.set(entry);
    this.settle = this.clock.every(CUE_MS, () => this.clear());
  }

  private clear(): void {
    this.settle?.();
    this.settle = null;
    this.shown.set(null);
  }
}
