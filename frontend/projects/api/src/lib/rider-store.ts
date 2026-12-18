import { InjectionToken, type Signal } from '@angular/core';

/** A person named on the device. There are no accounts: a rider is a name. */
export interface Rider {
  readonly id: string;
  /** The rider's name. It is data: render it as text, never as HTML. */
  readonly name: string;
  readonly lookId: string | null;
  readonly sceneryId: string | null;
  /** When the rider was added, in milliseconds since the epoch. */
  readonly createdAt: number;
}

/**
 * Why the store refused. `not-found`: no such rider. `no-rider`: nobody is riding. `empty`,
 * `too-long` and `duplicate`: the name of a rider to add was refused.
 */
export type RiderStoreErrorCode = 'not-found' | 'no-rider' | 'empty' | 'too-long' | 'duplicate';

/** A refusal by the rider store. A screen branches on `code`. */
export class RiderStoreError extends Error {
  constructor(readonly code: RiderStoreErrorCode) {
    super('The rider store refused: ' + code);
    this.name = 'RiderStoreError';
  }
}

/** The riders on the device and who is riding now. */
export interface RiderStore {
  /** The current rider, once `restore()` has run; `null` while nobody is chosen. */
  readonly current: Signal<Rider | null>;
  /** Reads the current rider kept from the last session. It reads the device once. */
  restore(): Promise<Rider | null>;
  /** Every rider on the device, in the order they were added. */
  list(): Promise<Rider[]>;
  /** Adds a rider and makes them current. It refuses a name that is empty, too long or taken. */
  add(name: string): Promise<Rider>;
  /** Makes a rider current. */
  choose(id: string): Promise<Rider>;
  /** Sets the current rider's look. */
  setLook(lookId: string): Promise<Rider>;
  /** Sets the current rider's scenery. */
  setScenery(sceneryId: string): Promise<Rider>;
}

export const RIDER_STORE = new InjectionToken<RiderStore>('RIDER_STORE');
