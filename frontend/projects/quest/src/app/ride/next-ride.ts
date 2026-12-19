import { Injectable, computed, inject, signal } from '@angular/core';
import { RIDER_STORE, ROUTE_CATALOG, SCENERY_CATALOG, type Route, type Scenery } from '@quest/api';
import { resolveScenery } from '@quest/domain/scenery';

/**
 * The ride about to be ridden: its route and its scenery. The ride flow chooses it from the address, so a
 * reload or a shared link lands on the same route. It is provided by the ride flow, and goes
 * when the rider leaves it.
 */
@Injectable()
export class NextRide {
  private readonly catalog = inject(ROUTE_CATALOG);
  private readonly sceneries = inject(SCENERY_CATALOG);
  private readonly riders = inject(RIDER_STORE);
  private readonly chosen = signal<Route | null>(null);
  private readonly offered = signal<readonly Scenery[]>([]);

  /** The route of the next ride; `null` until it has been read. */
  readonly route = this.chosen.asReadonly();

  /**
   * The scenery of the next ride: the rider's last choice, or the first in the list. It follows
   * the rider's choice as they make it. `null` until the list has been read, or if it cannot be.
   */
  readonly scenery = computed(() => resolveScenery(this.riders.current(), this.offered()));

  /** Makes the route with this ID the next ride's. Resolves `null` if no such route is shipped. */
  async choose(id: string): Promise<Route | null> {
    this.chosen.set(null);
    // The scenery never decides whether a ride can be ridden: a list that cannot be read
    // leaves the ride with no scenery to show, and the route is chosen all the same.
    void this.sceneries
      .list()
      .then((sceneries) => this.offered.set(sceneries))
      .catch(() => this.offered.set([]));
    const route = await this.catalog.get(id);
    this.chosen.set(route);
    return route;
  }
}
