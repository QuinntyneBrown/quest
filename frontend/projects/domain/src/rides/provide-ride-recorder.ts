import { DestroyRef, type Provider, computed, inject, signal } from '@angular/core';
import { BIKE_LINK, CLOCK, RIDER_STORE, RIDE_ENGINE, RIDE_SCENERY, RIDE_STORE } from '@quest/api';
import { IntensityState } from '../engine/intensity';
import { PowerMeter } from '../engine/power-model';
import { RideRecorder } from './ride-recorder';

/**
 * Binds the `RideRecorder` for the ride flow, beside the engine it follows. Provide it from the
 * flow's component, after `provideRideEngine()`, and inject it once there so that it records
 * from the ride's first second.
 */
export function provideRideRecorder(): Provider[] {
  return [
    {
      provide: RideRecorder,
      useFactory: () => {
        const riders = inject(RIDER_STORE);
        const recorder = new RideRecorder(
          inject(RIDE_ENGINE),
          inject(PowerMeter),
          inject(IntensityState),
          inject(BIKE_LINK),
          {
            riderId: computed(() => riders.current()?.id ?? null),
            // The scenery is read when the ride starts; a flow that binds none records none.
            sceneryId: inject(RIDE_SCENERY, { optional: true }) ?? signal(null),
          },
          inject(RIDE_STORE),
          inject(CLOCK),
        );
        inject(DestroyRef).onDestroy(() => recorder.dispose());
        return recorder;
      },
    },
  ];
}
