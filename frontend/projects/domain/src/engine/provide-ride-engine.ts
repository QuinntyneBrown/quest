import { DestroyRef, type Provider, inject } from '@angular/core';
import { BIKE_LINK, CLOCK, RIDE_ENGINE } from '@quest/api';
import { RideEngine } from './ride-engine';

/**
 * Binds `RIDE_ENGINE` for the ride flow, beside the bike link it reads. Provide it from the
 * flow's component, so the engine is disposed, and its timer released, when the rider leaves.
 */
export function provideRideEngine(): Provider[] {
  return [
    {
      provide: RIDE_ENGINE,
      useFactory: () => {
        const engine = new RideEngine(inject(CLOCK), inject(BIKE_LINK));
        inject(DestroyRef).onDestroy(() => engine.dispose());
        return engine;
      },
    },
  ];
}
