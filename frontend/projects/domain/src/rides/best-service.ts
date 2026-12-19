import { Injectable, inject } from '@angular/core';
import { type Bests, type ClosedRide, RIDE_STORE } from '@quest/api';
import { bestByRoute, bestOf } from './best-book';

/**
 * The personal bests, worked out from the rides each time they are asked for. There is no table
 * of bests, so a best can never disagree with the rides it comes from. Every question names
 * the rider: nobody is compared with another rider's ride.
 */
@Injectable()
export class BestService implements Bests {
  private readonly rides = inject(RIDE_STORE);

  async bestFor(riderId: string, routeId: string): Promise<ClosedRide | null> {
    return bestOf(await this.rides.listOnRoute(riderId, routeId));
  }

  async bestsFor(riderId: string): Promise<Map<string, ClosedRide>> {
    return bestByRoute(await this.rides.list(riderId));
  }
}
