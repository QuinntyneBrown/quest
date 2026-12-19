import { type Signal, signal } from '@angular/core';
import type { Clock, RideEngineContract } from '@quest/api';
import type { Subscription } from 'rxjs';
import { speedFromCadence } from './speed-from-cadence';

/**
 * How far the rider has moved through the scenery. Each second of the ride it adds the
 * distance covered at the cadence the bike reports, so the rider goes faster when they pedal
 * faster, stands still at 0 rpm, and does not move while the ride is paused, since a paused
 * ride has no seconds. It counts metres and knows no path: the scenery's path loops, and the
 * scene takes this distance round it, so the rider never comes to an end (L2-008).
 */
export class RiderMotion {
  private readonly travelled = signal(0);
  private readonly listening: Subscription[];
  /** The speed over the second just ridden, and when that second ended, to draw between seconds. */
  private speed = 0;
  private tickedAt = 0;

  /** The distance moved by the end of the last second ridden, in metres. */
  readonly metres: Signal<number> = this.travelled.asReadonly();

  constructor(
    private readonly engine: Pick<
      RideEngineContract,
      'second' | 'segmentStarted' | 'elapsed' | 'state'
    >,
    source: { readonly cadence: Signal<number> },
    private readonly clock: Pick<Clock, 'now'>,
  ) {
    this.listening = [
      // A ride's first segment starts at 0:00: every ride starts where the path starts.
      engine.segmentStarted.subscribe((entry) => {
        if (entry.index !== 0 || engine.elapsed() !== 0) return;
        this.travelled.set(0);
        this.speed = 0;
        this.tickedAt = this.clock.now();
      }),
      engine.second.subscribe(() => {
        this.speed = speedFromCadence(source.cadence());
        // One second at this speed is this many metres.
        this.travelled.update((metres) => metres + this.speed);
        this.tickedAt = this.clock.now();
      }),
    ];
  }

  /**
   * The distance now, for a frame drawn between two seconds: the rider carries on at the last
   * second's speed for at most the second that follows, and only while the ride is running.
   */
  now(): number {
    if (this.engine.state() !== 'running') return this.travelled();
    const sinceTick = Math.min(1, Math.max(0, (this.clock.now() - this.tickedAt) / 1000));
    return this.travelled() + this.speed * sinceTick;
  }

  /** Stops following the ride; the owner calls it on leaving. */
  dispose(): void {
    this.listening.forEach((subscription) => subscription.unsubscribe());
    this.listening.length = 0;
  }
}
