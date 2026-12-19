import { InjectionToken, type Signal } from '@angular/core';

/** The state of the Bluetooth link between Quest and the bike. */
export type BleState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

/** The lowest and highest resistance the bike reports. */
export interface ResistanceRange {
  readonly min: number;
  readonly max: number;
}

/**
 * Why the link refused. `unsupported`: the browser has no Web Bluetooth. `cancelled`: the rider
 * closed the picker. `failed`: the bike could not be connected. `lost`: no bike is connected now.
 */
export type BikeLinkErrorCode = 'unsupported' | 'cancelled' | 'failed' | 'lost';

/** A refusal by the link. A screen branches on `code`; the rider sees a generic message. */
export class BikeLinkError extends Error {
  constructor(readonly code: BikeLinkErrorCode) {
    super('The bike link refused: ' + code);
    this.name = 'BikeLinkError';
  }
}

/** The link to the bike. Everything outside `domain`'s `bluetooth/` sees the bike through it. */
export interface BikeLink {
  readonly ble: Signal<BleState>;
  /** The bike's name. It is data: render it as text, never as HTML. */
  readonly bikeName: Signal<string | null>;
  readonly range: Signal<ResistanceRange | null>;
  /** The resistance the bike reports. */
  readonly resistance: Signal<number | null>;
  /** The cadence the bike reports, in rpm. */
  readonly cadence: Signal<number>;
  /**
   * While the link is reconnecting, when it will stop trying, on the clock in milliseconds;
   * `null` at every other time.
   */
  readonly reconnectDeadline: Signal<number | null>;
  /** Connects to a bike the rider picks. */
  connect(): Promise<void>;
  /**
   * Reaches the same bike again, without the picker. A link that drops tries on its own for
   * 60 seconds; this resolves when it is connected and refuses with `lost` when it gives up.
   */
  reconnect(): Promise<void>;
  /** Asks the bike for a target resistance. */
  setTargetResistance(level: number): Promise<void>;
  /** Closes the link and releases everything it holds. */
  disconnect(): Promise<void>;
}

export const BIKE_LINK = new InjectionToken<BikeLink>('BIKE_LINK');
