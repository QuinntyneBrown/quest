import { InjectionToken } from '@angular/core';
import type { Rider } from './rider-store';
import type { ClosedRide } from './ride-store';

/** One rider's place on a route's leaderboard. */
export interface LeaderboardEntry {
  /** 1 for the first. No two riders share a place: a tie goes to the best set first. */
  readonly place: number;
  readonly rider: Rider;
  /** The rider's best ride on the route. */
  readonly best: ClosedRide;
}

/** The leaderboards: the device's riders ranked by their best on a route (L2-031). */
export interface Leaderboard {
  /**
   * The riders who have ridden the route to the end, ranked by their best work energy, highest
   * first. `excludingRideId` leaves one ride out, which gives the leaderboard as it stood
   * before that ride.
   */
  forRoute(routeId: string, options?: { excludingRideId?: string }): Promise<LeaderboardEntry[]>;
}

export const LEADERBOARD = new InjectionToken<Leaderboard>('LEADERBOARD');
