import { InjectionToken, type Signal } from '@angular/core';

/** A scenery to ride through. It changes what the rider sees and nothing about the workout. */
export interface Scenery {
  readonly id: string;
  readonly name: string;
  /** A line about the place, for its card. */
  readonly place: string;
  /** The thumbnail in words, for a rider who cannot see it. */
  readonly picture: string;
  /** The thumbnail's address, on Quest's own origin. */
  readonly thumbnail: string;
  /**
   * The folder of its 3D files, on Quest's own origin; absent until the scenery has been built,
   * when the ride draws a stand-in.
   */
  readonly assets?: string;
}

/** Why the sceneries could not be given. `unavailable`: the list could not be read. */
export type SceneryErrorCode = 'unavailable';

/** A refusal by the scenery catalog. A screen branches on `code`. */
export class SceneryError extends Error {
  constructor(readonly code: SceneryErrorCode) {
    super('The sceneries are ' + code);
    this.name = 'SceneryError';
  }
}

/** The sceneries shipped with Quest. */
export interface SceneryCatalog {
  /** Every scenery, in the order they are offered; the first is the one a new rider gets. */
  list(): Promise<Scenery[]>;
}

export const SCENERY_CATALOG = new InjectionToken<SceneryCatalog>('SCENERY_CATALOG');

/** The ID of the scenery the ride under way is ridden through; `null` when there is none. */
export const RIDE_SCENERY = new InjectionToken<Signal<string | null>>('RIDE_SCENERY');
