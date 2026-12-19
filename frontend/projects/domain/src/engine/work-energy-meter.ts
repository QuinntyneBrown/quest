import type { SegmentKind } from '@quest/api';

/**
 * A ride's work energy: the estimated power of every second of its work segments, summed, in
 * kJ. Warm-up, recovery and cool-down seconds add nothing (L2-015). It holds one number, so it
 * costs the same however long the ride.
 */
export class WorkEnergyMeter {
  private joules = 0;

  /** The work energy so far, in kJ. */
  get kj(): number {
    return this.joules / 1000;
  }

  /** Adds one second ridden at `watts` in a segment of this kind. A watt for a second is a joule. */
  add(kind: SegmentKind, watts: number): void {
    if (kind === 'work') this.joules += watts;
  }

  reset(): void {
    this.joules = 0;
  }
}
