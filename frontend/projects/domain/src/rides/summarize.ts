import type { ClosedRide } from '@quest/api';
import { bestOf } from './best-book';

/** How a ride stands against the rider's best on its route. */
export type RideOutcome =
  /** Ended before the route's end: kept, never the best. */
  | { readonly outcome: 'ended-early' }
  /** The first ride ridden to the end on the route: it is the best. */
  | { readonly outcome: 'first-ride' }
  /** It beat the best there was, by `marginKj`. */
  | { readonly outcome: 'new-best'; readonly marginKj: number; readonly previous: ClosedRide }
  /** It did not beat the best there was, by `gapKj`; 0 when it matched it. */
  | { readonly outcome: 'off-best'; readonly gapKj: number; readonly previous: ClosedRide };

/** A ride's outcome, with where it stands now. */
export type RideStanding = RideOutcome & {
  /** Whether it is the rider's best on the route today. */
  readonly isBest: boolean;
  /** The rider's best on the route today; `null` when no ride was ridden to the end. */
  readonly best: ClosedRide | null;
};

/**
 * Says what a ride came to against the rider's own rides on the same route: `rides` is all of
 * them, this one among them or not. The outcome is judged against the best of the rides that
 * started before it, so it reads the same however long ago the ride was.
 */
export function summarize(ride: ClosedRide, rides: readonly ClosedRide[]): RideStanding {
  const others = rides.filter((other) => other.id !== ride.id);
  const best = bestOf([...others, ride]);
  const standing = { isBest: best?.id === ride.id, best };
  if (ride.summary.endedEarly) return { outcome: 'ended-early', ...standing };
  const previous = bestOf(others.filter((other) => other.startedAt < ride.startedAt));
  if (!previous) return { outcome: 'first-ride', ...standing };
  const difference = ride.summary.workEnergyKj - previous.summary.workEnergyKj;
  return difference > 0
    ? { outcome: 'new-best', marginKj: difference, previous, ...standing }
    : { outcome: 'off-best', gapKj: Math.abs(difference), previous, ...standing };
}
