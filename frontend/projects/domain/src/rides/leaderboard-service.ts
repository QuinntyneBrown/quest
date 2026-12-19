import { Injectable, inject } from '@angular/core';
import {
  type ClosedRide,
  type Leaderboard,
  type LeaderboardEntry,
  RIDER_STORE,
  RIDE_STORE,
  type Rider,
} from '@quest/api';
import { bestOf } from './best-book';
import { rankRiders } from './rank-riders';

/**
 * The leaderboards, worked out from the rides each time they are asked for: each of the
 * device's riders is asked for their rides on the route, their best is taken, and the bests
 * are ranked. A household has a handful of riders, so that is a handful of reads; there is no
 * table of places to fall out of step with the rides.
 */
@Injectable()
export class LeaderboardService implements Leaderboard {
  private readonly riders = inject(RIDER_STORE);
  private readonly rides = inject(RIDE_STORE);

  async forRoute(
    routeId: string,
    options: { excludingRideId?: string } = {},
  ): Promise<LeaderboardEntry[]> {
    const riders = await this.riders.list();
    const bests = await Promise.all(
      riders.map(async (rider) => {
        const rides = await this.rides.listOnRoute(rider.id, routeId);
        return bestOf(rides.filter((ride) => ride.id !== options.excludingRideId));
      }),
    );
    const byId = new Map<string, Rider>(riders.map((rider) => [rider.id, rider]));
    return rankRiders(bests.filter((best): best is ClosedRide => best !== null)).flatMap(
      ({ place, best }) => {
        const rider = byId.get(best.riderId);
        return rider ? [{ place, rider, best }] : [];
      },
    );
  }
}
