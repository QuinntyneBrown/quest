import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CLOCK, RIDER_STORE, RIDE_STORE, ROUTE_CATALOG, type Route } from '@quest/api';
import { Btn } from '@quest/components/btn';
import { Chip } from '@quest/components/chip';
import { Empty } from '@quest/components/empty';
import { HistoryRow } from '@quest/components/history-row';
import { HistoryRowSkeleton } from '@quest/components/history-row-skeleton';
import { Icon } from '@quest/components/icon';
import { formatClock } from '@quest/domain/engine';
import { bestByRoute, formatRideDate } from '@quest/domain/rides';

/** A ride as its row shows it. */
interface RideView {
  readonly id: string;
  readonly routeId: string;
  readonly route: string;
  readonly when: string;
  readonly duration: string;
  readonly outputKj: number;
  readonly workEnergyKj: number;
  readonly endedEarly: boolean;
  /** Whether it is the rider's personal best on its route. */
  readonly best: boolean;
}

/**
 * The ride history: the current rider's rides on this device, newest first, each linking to its
 * summary, with a filter by route. No other rider's ride is asked for or shown.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Btn, Chip, Empty, HistoryRow, HistoryRowSkeleton, Icon, RouterLink],
  selector: 'qs-history-page',
  styleUrl: './history.scss',
  templateUrl: './history.html',
})
export class HistoryPage {
  private readonly rides = inject(RIDE_STORE);
  private readonly catalog = inject(ROUTE_CATALOG);
  private readonly clock = inject(CLOCK);
  protected readonly rider = inject(RIDER_STORE).current;

  /** The routes, for the filter and the rows' names; empty until they are read. */
  protected readonly routes = signal<readonly Route[]>([]);
  /** The rider's rides, newest first; `null` while they are read. */
  protected readonly all = signal<readonly RideView[] | null>(null);
  /** Whether the rides could not be read. */
  protected readonly failed = signal(false);
  /** The route whose rides are shown; `null` for all routes. */
  protected readonly routeId = signal<string | null>(null);

  protected readonly shown = computed(() => {
    const routeId = this.routeId();
    const all = this.all();
    return all && routeId ? all.filter((ride) => ride.routeId === routeId) : all;
  });
  /** The route the filter is on. */
  protected readonly filtered = computed(
    () => this.routes().find((route) => route.id === this.routeId()) ?? null,
  );
  /** "9 rides.", "1 ride.", or nothing while there are none to count. */
  protected readonly count = computed(() => {
    const rides = this.all()?.length;
    return rides ? `${rides} ${rides === 1 ? 'ride' : 'rides'}.` : '';
  });

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.failed.set(false);
    this.all.set(null);
    const rider = this.rider();
    try {
      const [routes, rides] = await Promise.all([
        this.catalog.list(),
        rider ? this.rides.list(rider.id) : [],
      ]);
      const names = new Map(routes.map((route) => [route.id, route.name]));
      const now = this.clock.now();
      const bests = bestByRoute(rides);
      this.routes.set(routes);
      this.all.set(
        rides.map((ride) => ({
          id: ride.id,
          routeId: ride.routeId,
          // A route that no longer ships with Quest keeps its rides, under its ID.
          route: names.get(ride.routeId) ?? ride.routeId,
          when: formatRideDate(ride.startedAt, now),
          duration: formatClock(ride.summary.duration),
          outputKj: ride.summary.outputKj,
          workEnergyKj: ride.summary.workEnergyKj,
          endedEarly: ride.summary.endedEarly,
          best: bests.get(ride.routeId)?.id === ride.id,
        })),
      );
    } catch {
      this.failed.set(true);
    }
  }
}
