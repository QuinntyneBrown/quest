import { Injectable, inject, signal } from '@angular/core';
import { ROUTE_CATALOG, type Route } from '@quest/api';

/**
 * The ride about to be ridden: its route. The ride flow chooses it from the address, so a
 * reload or a shared link lands on the same route. It is provided by the ride flow, and goes
 * when the rider leaves it.
 */
@Injectable()
export class NextRide {
  private readonly catalog = inject(ROUTE_CATALOG);
  private readonly chosen = signal<Route | null>(null);

  /** The route of the next ride; `null` until it has been read. */
  readonly route = this.chosen.asReadonly();

  /** Makes the route with this ID the next ride's. Resolves `null` if no such route is shipped. */
  async choose(id: string): Promise<Route | null> {
    this.chosen.set(null);
    const route = await this.catalog.get(id);
    this.chosen.set(route);
    return route;
  }
}
