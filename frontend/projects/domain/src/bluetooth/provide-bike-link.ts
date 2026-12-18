import { type Provider, inject } from '@angular/core';
import { BIKE_LINK, CLOCK } from '@quest/api';
import { SimulatedBikeLink } from './simulated-bike-link';

/**
 * Binds `BIKE_LINK` for the route that owns the bike: the simulated bike when Quest was opened
 * with `?simulate`. Call it on the lazy route of the ride flow, never in the root, so the link's
 * code stays out of the initial bundle and its state goes when the rider leaves.
 */
export function provideBikeLink(search: string = globalThis.location?.search ?? ''): Provider[] {
  if (!new URLSearchParams(search).has('simulate')) return [];
  return [{ provide: BIKE_LINK, useFactory: () => new SimulatedBikeLink(inject(CLOCK)) }];
}
