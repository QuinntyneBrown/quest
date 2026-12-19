import { DestroyRef, type Provider, effect, inject, untracked } from '@angular/core';
import { BIKE_LINK, CLOCK, POWER_MODEL, RIDE_ENGINE } from '@quest/api';
import { IntensityState } from './intensity';
import { PowerMeter, estimatePower } from './power-model';
import { ResistanceController } from './resistance-controller';
import { RideEngine } from './ride-engine';
import { RiderMotion } from './rider-motion';
import { SegmentCueTimer } from './segment-cue-timer';

/**
 * Binds `RIDE_ENGINE` for the ride flow, beside the bike link it reads, and the
 * `ResistanceController` that puts each segment's target on the bike. Provide it from the
 * flow's component, so both are disposed, and the engine's timer released, when the rider
 * leaves. The flow injects `ResistanceController` once, so that it follows the ride from the
 * start.
 */
export function provideRideEngine(): Provider[] {
  return [
    {
      provide: RIDE_ENGINE,
      useFactory: () => {
        const link = inject(BIKE_LINK);
        const engine = new RideEngine(inject(CLOCK), link);
        // The ride waits for a dropped bike the moment the link says so, not a tick later.
        effect(() => {
          link.ble();
          untracked(() => engine.sync());
        });
        inject(DestroyRef).onDestroy(() => engine.dispose());
        return engine;
      },
    },
    {
      provide: IntensityState,
      useFactory: () => {
        const intensity = new IntensityState(inject(RIDE_ENGINE));
        inject(DestroyRef).onDestroy(() => intensity.dispose());
        return intensity;
      },
    },
    {
      provide: ResistanceController,
      useFactory: () => {
        const controller = new ResistanceController(
          inject(RIDE_ENGINE),
          inject(IntensityState),
          inject(BIKE_LINK),
        );
        inject(DestroyRef).onDestroy(() => controller.dispose());
        return controller;
      },
    },
    // The one power model: the ride screen, the record and the work energy all use it.
    { provide: POWER_MODEL, useValue: { watts: estimatePower } },
    {
      provide: PowerMeter,
      useFactory: () => {
        const meter = new PowerMeter(inject(RIDE_ENGINE), inject(BIKE_LINK), inject(POWER_MODEL));
        inject(DestroyRef).onDestroy(() => meter.dispose());
        return meter;
      },
    },
    {
      provide: RiderMotion,
      useFactory: () => {
        const motion = new RiderMotion(inject(RIDE_ENGINE), inject(BIKE_LINK), inject(CLOCK));
        inject(DestroyRef).onDestroy(() => motion.dispose());
        return motion;
      },
    },
    {
      provide: SegmentCueTimer,
      useFactory: () => {
        const timer = new SegmentCueTimer(inject(CLOCK), inject(RIDE_ENGINE));
        inject(DestroyRef).onDestroy(() => timer.dispose());
        return timer;
      },
    },
  ];
}
