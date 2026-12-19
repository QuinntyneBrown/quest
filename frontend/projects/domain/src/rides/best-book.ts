import type { ClosedRide } from '@quest/api';

/**
 * The personal best among one rider's rides on one route: the ride ridden to the end with the
 * most work energy. A ride that ended early is never the best, and a tie goes to the earlier
 * ride, since the later one did not beat it. `null` when no ride was ridden to the end.
 */
export function bestOf(rides: readonly ClosedRide[]): ClosedRide | null {
  let best: ClosedRide | null = null;
  for (const ride of rides) {
    if (ride.summary.endedEarly) continue;
    if (
      !best ||
      ride.summary.workEnergyKj > best.summary.workEnergyKj ||
      (ride.summary.workEnergyKj === best.summary.workEnergyKj && ride.startedAt < best.startedAt)
    )
      best = ride;
  }
  return best;
}

/** The personal best on each route among one rider's rides, by route ID. */
export function bestByRoute(rides: readonly ClosedRide[]): Map<string, ClosedRide> {
  const byRoute = new Map<string, ClosedRide[]>();
  for (const ride of rides) byRoute.set(ride.routeId, [...(byRoute.get(ride.routeId) ?? []), ride]);
  const bests = new Map<string, ClosedRide>();
  for (const [routeId, onRoute] of byRoute) {
    const best = bestOf(onRoute);
    if (best) bests.set(routeId, best);
  }
  return bests;
}
