import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { RIDE_ENGINE } from '@quest/api';
import { formatClock } from '@quest/domain/engine';
import { NextRide } from '../../ride/next-ride';

/**
 * The ride. So far it shows the route and the ride clock; the cockpit joins it with the ride
 * screen slice. A ride lives only in memory, so an address opened without one, as after a
 * reload, leads back to ride setup.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'qs-ride-page',
  styleUrl: './ride.scss',
  templateUrl: './ride.html',
})
export class RidePage {
  private readonly engine = inject(RIDE_ENGINE);
  protected readonly route = inject(NextRide).route;
  protected readonly clock = computed(() => formatClock(this.engine.elapsed()));

  constructor() {
    if (this.engine.state() === 'ready')
      void inject(Router).navigate(['..'], {
        relativeTo: inject(ActivatedRoute),
        replaceUrl: true,
      });
  }
}
