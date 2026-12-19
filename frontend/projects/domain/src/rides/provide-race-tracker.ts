import { DestroyRef, type Provider, computed, inject } from '@angular/core';
import { BESTS, RIDER_STORE, RIDE_ENGINE, RIDE_STORE } from '@quest/api';
import { PowerMeter } from '../engine/power-model';
import { RaceTracker } from './race-tracker';

/**
 * Binds the `RaceTracker` for the ride flow, beside the engine it follows. Provide it from the
 * flow's component, after `provideRideEngine()`, and inject it once there so that it follows
 * the ride from its first second.
 */
export function provideRaceTracker(): Provider[] {
  return [
    {
      provide: RaceTracker,
      useFactory: () => {
        const riders = inject(RIDER_STORE);
        const tracker = new RaceTracker(
          inject(RIDE_ENGINE),
          inject(PowerMeter),
          inject(BESTS),
          inject(RIDE_STORE),
          computed(() => riders.current()?.id ?? null),
        );
        inject(DestroyRef).onDestroy(() => tracker.dispose());
        return tracker;
      },
    },
  ];
}
