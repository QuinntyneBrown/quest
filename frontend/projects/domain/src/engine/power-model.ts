import { type Signal, computed, signal } from '@angular/core';
import type { PowerModel, RideEngineContract, RideSecond } from '@quest/api';
import { Subject, type Subscription } from 'rxjs';

// The model of ADR 0004: P = (22 + 13.45 × r) × (c / 86)^1.6 watts, and 0 W at 0 rpm.
const BASE_WATTS = 22;
const WATTS_PER_LEVEL = 13.45;
const REFERENCE_CADENCE = 86;
const CADENCE_EXPONENT = 1.6;

/**
 * Estimates power in watts from the resistance the bike reports and the cadence in rpm. It is 0
 * for a cadence of 0 or less. Nothing is rounded: callers round for display only.
 */
export function estimatePower(resistance: number, cadence: number): number {
  if (!(cadence > 0)) return 0;
  return (
    (BASE_WATTS + WATTS_PER_LEVEL * resistance) *
    Math.pow(cadence / REFERENCE_CADENCE, CADENCE_EXPONENT)
  );
}

/** One second of a ride with the power it was ridden at. */
export interface PowerSecond extends RideSecond {
  readonly cadence: number;
  /** The resistance the bike reported; `null` if it had reported none. */
  readonly resistance: number | null;
  /** The estimated power, unrounded. */
  readonly watts: number;
}

/** The bike link, as far as the meter reads it. */
export interface PowerSource {
  readonly cadence: Signal<number>;
  readonly resistance: Signal<number | null>;
}

/**
 * The power of a ride: the watts now, from what the bike reports, and the output so far, summed
 * one second at a time. The ride screen shows these, and the record stores each second's value
 * from `second`, so every watt comes from one place. Both inputs are the bike's: the resistance
 * is the reported one, not the target, so power follows what the rider pedals against.
 */
export class PowerMeter {
  private readonly joules = signal(0);
  private readonly seconds = new Subject<PowerSecond>();
  private readonly listening: Subscription[];

  /** The estimated power now, unrounded; 0 until the bike has reported a resistance. */
  readonly watts: Signal<number>;
  /** The output of the ride so far, in joules. */
  readonly outputJoules = this.joules.asReadonly();
  /** Each second of the ride with its cadence, resistance and power. */
  readonly second = this.seconds.asObservable();

  constructor(
    engine: Pick<RideEngineContract, 'second' | 'segmentStarted' | 'elapsed'>,
    source: PowerSource,
    model: PowerModel,
  ) {
    this.watts = computed(() => {
      const resistance = source.resistance();
      return resistance === null ? 0 : model.watts(resistance, source.cadence());
    });
    this.listening = [
      // A ride's first segment starts at 0:00: every ride begins with no output.
      engine.segmentStarted.subscribe((entry) => {
        if (entry.index === 0 && engine.elapsed() === 0) this.joules.set(0);
      }),
      engine.second.subscribe((second) => {
        const watts = this.watts();
        // One second at this power is this many joules.
        this.joules.update((total) => total + watts);
        this.seconds.next({
          ...second,
          cadence: source.cadence(),
          resistance: source.resistance(),
          watts,
        });
      }),
    ];
  }

  /** Stops following the ride; the meter's owner calls it on leaving. */
  dispose(): void {
    this.listening.forEach((subscription) => subscription.unsubscribe());
    this.listening.length = 0;
    this.seconds.complete();
  }
}
