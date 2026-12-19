import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { RIDE_SCENERY } from '@quest/api';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { provideBikeLink } from '@quest/domain/bluetooth';
import {
  PowerMeter,
  ResistanceController,
  RiderMotion,
  SegmentCueTimer,
  provideRideEngine,
} from '@quest/domain/engine';
import {
  RaceTracker,
  RideRecorder,
  provideRaceTracker,
  provideRideRecorder,
} from '@quest/domain/rides';
import { BikeSession } from './bike-session';
import { NextRide } from './next-ride';

/**
 * The ride flow: ride setup and, as they are built, the ride and its summary. It provides the
 * bike link, the session that owns it, the ride engine and the next ride. They are the component's own
 * providers, not the route's: a route's providers live as long as the app, a component's go
 * when the rider leaves, and so the link is released then.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Btn, Empty, Icon, RouterOutlet],
  providers: [
    provideBikeLink(),
    provideRideEngine(),
    NextRide,
    // The scenery is the ride's backdrop and a line of its record; the engine never reads it.
    {
      provide: RIDE_SCENERY,
      useFactory: () => {
        const scenery = inject(NextRide).scenery;
        return computed(() => scenery()?.id ?? null);
      },
    },
    provideRideRecorder(),
    provideRaceTracker(),
    BikeSession,
  ],
  selector: 'qs-ride-flow',
  styleUrl: './ride-flow.scss',
  templateUrl: './ride-flow.html',
})
export class RideFlow {
  private readonly nextRide = inject(NextRide);
  private readonly router = inject(Router);

  /** The route's ID, from the address. */
  readonly id = input.required<string>();
  /** Whether the route could not be read. */
  protected readonly failed = signal(false);

  constructor() {
    // The session starts with the flow, whether or not a page asks for it.
    inject(BikeSession);
    // So does the controller that puts each segment's target on the bike.
    inject(ResistanceController);
    // And the cue's timer, so that the first segment of a ride is cued.
    inject(SegmentCueTimer);
    // And the power meter, so that the output counts from the ride's first second.
    inject(PowerMeter);
    // And the recorder, so that the ride is kept from its first second.
    inject(RideRecorder);
    // And the rider's way through the scenery, which starts where the ride does.
    inject(RiderMotion);
    // And the race with the rider's best, which starts with the ride.
    inject(RaceTracker);
    effect(() => void this.choose(this.id()));
  }

  protected async choose(id: string): Promise<void> {
    this.failed.set(false);
    try {
      // A ride on a route Quest does not ship is not found; the address stays as asked.
      if (!(await this.nextRide.choose(id)))
        await this.router.navigateByUrl('/not-found', { skipLocationChange: true });
    } catch {
      this.failed.set(true);
    }
  }
}
