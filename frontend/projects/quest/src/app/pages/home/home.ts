import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BESTS, RIDER_STORE, ROUTE_CATALOG, type Route, type TimelineEntry } from '@quest/api';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { PersonalBest } from '@quest/components/personal-best';
import { RouteCard } from '@quest/components/route-card';
import { RouteCardSkeleton } from '@quest/components/route-card-skeleton';
import { SegmentLegend } from '@quest/components/segment-legend';
import { RouteTimeline, routeSummary } from '@quest/domain/engine';

import version from '../../../../../../../VERSION' with { loader: 'text' };

/** A route as its card shows it. */
interface RouteView {
  readonly route: Route;
  readonly minutes: number;
  readonly laps: number;
  readonly profile: string;
  readonly bars: readonly TimelineEntry[];
  /** The rider's best work energy on it, in kJ; `null` when they have none. */
  readonly bestKj: number | null;
}

/** The home page: the routes shipped with Quest, to choose the next ride from. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Btn,
    Empty,
    Icon,
    PersonalBest,
    RouteCard,
    RouteCardSkeleton,
    RouterLink,
    SegmentLegend,
  ],
  selector: 'qs-home-page',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class HomePage {
  protected readonly version = version.trim();
  private readonly catalog = inject(ROUTE_CATALOG);
  private readonly bests = inject(BESTS);
  protected readonly rider = inject(RIDER_STORE).current;

  /** The routes; `null` while they are read. */
  protected readonly routes = signal<readonly RouteView[] | null>(null);
  /** Whether the routes could not be read. */
  protected readonly failed = signal(false);

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.failed.set(false);
    this.routes.set(null);
    try {
      const rider = this.rider();
      const [routes, bests] = await Promise.all([
        this.catalog.list(),
        // A device whose rides cannot be read still offers its routes, with no bests.
        rider ? this.bests.bestsFor(rider.id).catch(() => null) : null,
      ]);
      this.routes.set(
        routes.map((route) => {
          const { minutes, laps, profile } = routeSummary(route);
          return {
            route,
            minutes,
            laps,
            profile,
            bars: RouteTimeline.of(route).entries,
            bestKj: bests?.get(route.id)?.summary.workEnergyKj ?? null,
          };
        }),
      );
    } catch {
      this.failed.set(true);
    }
  }
}
