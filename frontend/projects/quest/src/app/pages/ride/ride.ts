import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BIKE_LINK, RIDE_ENGINE } from '@quest/api';
import { Ble } from '@quest/components/ble';
import { Btn } from '@quest/components/btn';
import { Icon } from '@quest/components/icon';
import { Resistance } from '@quest/components/resistance';
import { RideClock } from '@quest/components/ride-clock';
import { RideLap } from '@quest/components/ride-lap';
import { RouteStrip } from '@quest/components/route-strip';
import { SegmentPanel } from '@quest/components/segment-panel';
import { clampToRange, formatClock, rideReadout } from '@quest/domain/engine';
import { NextRide } from '../../ride/next-ride';

/** The range taken for a bike that has not reported one. */
const ASSUMED_RANGE = { min: 1, max: 32 };

/**
 * The ride screen: the cockpit over the scene. It binds the engine's and the link's signals to
 * presentation components and holds no rule of its own. A ride lives only in memory, so this
 * address opened without one, as after a reload, leads back to ride setup.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ble, Btn, Icon, Resistance, RideClock, RideLap, RouteStrip, RouterLink, SegmentPanel],
  selector: 'qs-ride-page',
  styleUrl: './ride.scss',
  templateUrl: './ride.html',
})
export class RidePage {
  protected readonly engine = inject(RIDE_ENGINE);
  protected readonly link = inject(BIKE_LINK);
  protected readonly route = inject(NextRide).route;

  /** What the screen reads off the ride at this second; `null` until a ride has started. */
  protected readonly view = computed(() => {
    const elapsed = this.engine.elapsed();
    const readout = rideReadout(this.engine.entries(), elapsed);
    if (!readout) return null;
    const { entry, next } = readout;
    return {
      ...readout,
      elapsed,
      clock: formatClock(elapsed),
      rideLeft: formatClock(readout.rideLeft),
      segmentLeft: formatClock(readout.segmentLeft),
      progress: `Ride progress: ${formatClock(elapsed)} of ${formatClock(readout.length)}`,
      // The target is what was sent to the bike: the route's value, within the bike's range.
      target: clampToRange(entry.targetResistance, this.link.range() ?? ASSUMED_RANGE),
      next: next && {
        kind: next.kind,
        targetResistance: clampToRange(next.targetResistance, this.link.range() ?? ASSUMED_RANGE),
        length: formatClock(next.seconds),
      },
    };
  });

  constructor() {
    if (this.engine.state() === 'ready')
      void inject(Router).navigate(['..'], {
        relativeTo: inject(ActivatedRoute),
        replaceUrl: true,
      });
  }
}
