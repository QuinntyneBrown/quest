import { InjectionToken } from '@angular/core';
import type { ClosedRide } from './ride-store';

/** The personal bests: a rider's finished ride with the most work energy on a route (L2-015). */
export interface Bests {
  /** The rider's best on a route; `null` when they have never ridden it to the end. */
  bestFor(riderId: string, routeId: string): Promise<ClosedRide | null>;
  /** The rider's best on every route they have ridden to the end, by route ID. */
  bestsFor(riderId: string): Promise<Map<string, ClosedRide>>;
}

export const BESTS = new InjectionToken<Bests>('BESTS');
