import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RIDER_STORE, ROUTE_CATALOG, type Route } from '@quest/api';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { RouteCard } from '@quest/components/route-card';
import { RouteCardSkeleton } from '@quest/components/route-card-skeleton';
import { SegmentLegend } from '@quest/components/segment-legend';
import { RouteTimeline, type TimelineEntry, routeSummary } from '@quest/domain/engine';

/** A route as its card shows it. */
interface RouteView {
  readonly route: Route;
  readonly minutes: number;
  readonly laps: number;
  readonly profile: string;
  readonly bars: readonly TimelineEntry[];
}

/** The home page: the routes shipped with Quest, to choose the next ride from. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Btn, Empty, Icon, RouteCard, RouteCardSkeleton, RouterLink, SegmentLegend],
  selector: 'qs-home-page',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class HomePage {
  private readonly catalog = inject(ROUTE_CATALOG);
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
      const routes = await this.catalog.list();
      this.routes.set(
        routes.map((route) => {
          const { minutes, laps, profile } = routeSummary(route);
          return { route, minutes, laps, profile, bars: RouteTimeline.of(route).entries };
        }),
      );
    } catch {
      this.failed.set(true);
    }
  }
}
