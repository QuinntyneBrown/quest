import { type Provider, inject } from '@angular/core';
import { BIKE_LINK, CLOCK } from '@quest/api';
import { SimulatedBikeLink } from './simulated-bike-link';
import { WebBluetoothBikeLink } from './web-bluetooth-bike-link';

/** Whether Quest was opened with `?simulate`, to ride the simulated bike. */
export function isSimulated(search: string = globalThis.location?.search ?? ''): boolean {
  return new URLSearchParams(search).has('simulate');
}

/**
 * Binds `BIKE_LINK` for the route that owns the bike: the simulated bike when Quest was opened
 * with `?simulate`, and the bike over Web Bluetooth otherwise. Call it on the lazy route of the
 * ride flow, never in the root, so the link's code stays out of the initial bundle and its
 * state goes when the rider leaves.
 */
export function provideBikeLink(search?: string): Provider[] {
  const simulated = isSimulated(search);
  return [
    {
      provide: BIKE_LINK,
      useFactory: () => {
        const clock = inject(CLOCK);
        return simulated ? new SimulatedBikeLink(clock) : new WebBluetoothBikeLink(clock);
      },
    },
  ];
}
