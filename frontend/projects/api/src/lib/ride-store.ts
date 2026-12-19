import { InjectionToken } from '@angular/core';
import type { SegmentKind } from './route';

/** One second of a ride, as it is recorded. */
export interface RideSample {
  /** The second of the ride this is: 1 for the first. */
  readonly t: number;
  /** The lap it was ridden in, from 1; 0 in the warm-up and the cool-down. */
  readonly lap: number;
  /** The place in the ride of the segment it was ridden in, from 0. */
  readonly segment: number;
  readonly kind: SegmentKind;
  /** The cadence the bike reported, in rpm. */
  readonly cadence: number;
  /** The resistance the bike reported; `null` if it had reported none. */
  readonly resistance: number | null;
  /** The target resistance the bike had been sent. */
  readonly targetResistance: number;
  /** The estimated power, in watts, unrounded. */
  readonly watts: number;
}

/** What is known of a ride when it starts. */
export interface RideStart {
  readonly id: string;
  readonly riderId: string;
  readonly routeId: string;
  /** The scenery ridden through; `null` when none was chosen. */
  readonly sceneryId: string | null;
  /** When the ride started, in milliseconds since the epoch. */
  readonly startedAt: number;
}

/** What a ride came to, written when it ends. */
export interface RideSummary {
  /** The seconds ridden. */
  readonly duration: number;
  readonly lapsFinished: number;
  readonly averagePower: number;
  readonly maxPower: number;
  readonly averageCadence: number;
  readonly maxCadence: number;
  /** The output of the whole ride, in kJ. */
  readonly outputKj: number;
  /** The output of its work segments alone, in kJ (L2-015). */
  readonly workEnergyKj: number;
  /** Whether the rider ended it before the route's end. */
  readonly endedEarly: boolean;
  /** Every change of intensity, with the second of the ride it was made at. */
  readonly intensity: readonly { readonly second: number; readonly level: number }[];
}

/** A ride on the device: `open` while it is ridden, `closed` with its summary once it has ended. */
export type RideRecord = RideStart &
  (
    | { readonly status: 'open'; readonly summary: null }
    | { readonly status: 'closed'; readonly summary: RideSummary }
  );

/** A ride that has ended, with what it came to. */
export type ClosedRide = Extract<RideRecord, { status: 'closed' }>;

/** Why the store refused. `not-found`: no such ride. `closed`: the ride has already ended. */
export type RideStoreErrorCode = 'not-found' | 'closed';

/** A refusal by the ride store. A screen branches on `code`. */
export class RideStoreError extends Error {
  constructor(readonly code: RideStoreErrorCode) {
    super('The ride store refused: ' + code);
    this.name = 'RideStoreError';
  }
}

/** The rides kept on the device. Nothing here leaves it. */
export interface RideStore {
  /** Starts a ride's record. */
  open(start: RideStart): Promise<void>;
  /** Adds one second to an open ride. */
  append(rideId: string, sample: RideSample): Promise<void>;
  /** Ends a ride's record with what it came to. */
  close(rideId: string, summary: RideSummary): Promise<RideRecord>;
  /**
   * Closes every ride that was cut short before it could be closed, from the samples kept, as
   * ended early. `isLive` says whether a ride is still being ridden, here or in another tab;
   * such a ride is left alone. It resolves with the rides it closed.
   */
  recoverOpen(isLive?: (rideId: string) => Promise<boolean>): Promise<RideRecord[]>;
  /** A rider's ended rides, newest first. No other rider's ride is among them. */
  list(riderId: string): Promise<ClosedRide[]>;
  /** A rider's ended rides on one route, newest first. */
  listOnRoute(riderId: string, routeId: string): Promise<ClosedRide[]>;
  /** One ride, or `null` when the device has none with that ID. */
  get(id: string): Promise<RideRecord | null>;
  /** The seconds of a ride, in order. */
  samples(id: string): Promise<RideSample[]>;
}

export const RIDE_STORE = new InjectionToken<RideStore>('RIDE_STORE');
