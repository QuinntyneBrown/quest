import type { Signal } from '@angular/core';
import type { RideEngineContract, ResistanceRange, TimelineEntry } from '@quest/api';
import type { Subscription } from 'rxjs';

/** The range taken for a bike that has not reported one. */
const ASSUMED_RANGE: ResistanceRange = { min: 1, max: 32 };

/** Keeps a level within the range the bike reports: the nearest end, if it is outside. */
export function clampToRange(level: number, range: ResistanceRange): number {
  return Math.min(range.max, Math.max(range.min, level));
}

/** The bike link, as far as the controller uses it. */
export interface ResistanceTarget {
  readonly range: Signal<ResistanceRange | null>;
  setTargetResistance(level: number): Promise<void>;
}

/**
 * Puts the route's resistance on the bike, and is the only caller of
 * `BikeLink.setTargetResistance`. At each segment start it sends that segment's target, clamped
 * to the bike's range, in the same tick. The engine starts no segment while the ride is paused
 * or over, so nothing is sent then. When a bike that dropped comes back it sends the current
 * segment's target again. When the ride ends, finished or early, it sets the bike to
 * the lowest resistance of its range, once.
 */
export class ResistanceController {
  private readonly listening: Subscription[];

  constructor(
    engine: Pick<RideEngineContract, 'segmentStarted' | 'ended' | 'reconnected' | 'entry'>,
    private readonly link: ResistanceTarget,
  ) {
    this.listening = [
      engine.segmentStarted.subscribe((entry) => this.onSegmentStarted(entry)),
      engine.ended.subscribe(() => this.release()),
      // A bike that dropped has forgotten its target: send the current segment's again.
      engine.reconnected.subscribe(() => {
        const entry = engine.entry();
        if (entry) this.onSegmentStarted(entry);
      }),
    ];
  }

  /** Sets the bike to its lowest resistance: the ride is over and the rider can spin down. */
  release(): void {
    this.send(this.range().min);
  }

  /** Stops following the ride; the controller's owner calls it on leaving. */
  dispose(): void {
    this.listening.forEach((subscription) => subscription.unsubscribe());
    this.listening.length = 0;
  }

  private onSegmentStarted(entry: TimelineEntry): void {
    this.send(clampToRange(entry.targetResistance, this.range()));
  }

  private range(): ResistanceRange {
    return this.link.range() ?? ASSUMED_RANGE;
  }

  private send(level: number): void {
    // A bike that cannot be written to has dropped; the link says so, and the next segment
    // start, or the reconnect, sends the target again.
    this.link.setTargetResistance(level).catch(() => undefined);
  }
}
