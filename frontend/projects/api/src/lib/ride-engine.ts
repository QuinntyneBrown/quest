import { InjectionToken, type Signal } from '@angular/core';
import type { Observable } from 'rxjs';
import type { Route, TimelineEntry } from './route';

/**
 * Where a ride is. `ready`: not started. `running`: the clock is counting. `paused`: the rider
 * stopped it. `reconnecting`: the bike dropped and the clock waits for it. `finished`: the route
 * was ridden to its end. `ended-early`: the rider ended it before that.
 */
export type RideState =
  'ready' | 'running' | 'paused' | 'reconnecting' | 'finished' | 'ended-early';

/** One second of a ride that has just been ridden. */
export interface RideSecond {
  /** How many seconds of the ride have been ridden, this one included. */
  readonly elapsed: number;
  /** The stretch of the route this second was ridden in. */
  readonly entry: TimelineEntry;
}

/** Why the engine refused. `not-connected`: no bike. `already-started`: a ride is under way. */
export type RideEngineErrorCode = 'not-connected' | 'already-started';

/** A refusal by the ride engine. A screen branches on `code`. */
export class RideEngineError extends Error {
  constructor(readonly code: RideEngineErrorCode) {
    super('The ride engine refused: ' + code);
    this.name = 'RideEngineError';
  }
}

/**
 * A ride: a clock from 0:00 and the route's timeline stepping under it. The bike's resistance,
 * the record, the race against the best and the ride screen all follow its seconds.
 */
export interface RideEngineContract {
  readonly state: Signal<RideState>;
  /** The seconds ridden. It stops while the ride is paused or reconnecting. */
  readonly elapsed: Signal<number>;
  /** The route being ridden; `null` before a ride starts. */
  readonly route: Signal<Route | null>;
  /** The stretch of the route being ridden; `null` before a ride starts. */
  readonly entry: Signal<TimelineEntry | null>;
  /** The whole ride, in the order it is ridden; empty before a ride starts. */
  readonly entries: Signal<readonly TimelineEntry[]>;
  /** The length of the ride, in seconds. */
  readonly length: Signal<number>;
  /** Each stretch of the route as it starts, the first one when the ride starts. */
  readonly segmentStarted: Observable<TimelineEntry>;
  /** Each second as it is completed. */
  readonly second: Observable<RideSecond>;
  /** The bike has come back after dropping; the ride resumes when `resumeIn` reaches 0. */
  readonly reconnected: Observable<void>;
  /**
   * The seconds until a ride whose bike has come back resumes, counting down from 3; `null`
   * at every other time.
   */
  readonly resumeIn: Signal<number | null>;
  /** How the ride ended, once: `finished`, or `ended-early`. */
  readonly ended: Observable<'finished' | 'ended-early'>;
  /** Starts the ride at 0:00 with the route's first segment. It needs a connected bike. */
  start(route: Route): void;
  /** Stops the clock and the segments where they are. */
  pause(): void;
  /** Continues from where the ride was paused. */
  resume(): void;
  /** Ends the ride before the route's end. */
  end(): void;
}

export const RIDE_ENGINE = new InjectionToken<RideEngineContract>('RIDE_ENGINE');
