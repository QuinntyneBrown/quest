import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  CLOCK,
  LEADERBOARD,
  LOOK_CATALOG,
  type Look,
  RIDER_STORE,
  RIDE_STORE,
  ROUTE_CATALOG,
  type Route,
} from '@quest/api';
import { BackLink } from '@quest/components/back-link';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { LeaderboardList, type LeaderboardRow } from '@quest/components/leaderboard-list';
import { Panel } from '@quest/components/panel';
import { ProfileAxis } from '@quest/components/profile-axis';
import { RouteProfile } from '@quest/components/route-profile';
import { SegmentLegend } from '@quest/components/segment-legend';
import { Tag } from '@quest/components/tag';
import { WorkTrend } from '@quest/components/work-trend';
import { RouteTimeline, formatClock, routeSummary } from '@quest/domain/engine';
import { resolveLook } from '@quest/domain/looks';
import {
  type TrendRide,
  bestOf,
  formatRideDay,
  formatRideShortDay,
  ordinal,
  workTrend,
} from '@quest/domain/rides';

/** How many of the rider's latest rides on a route its details show. */
const RIDES_SHOWN = 20;

/** Route details: what a route asks, segment by segment, and the way to ride it. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BackLink,
    Btn,
    Empty,
    Icon,
    LeaderboardList,
    Panel,
    ProfileAxis,
    RouteProfile,
    RouterLink,
    SegmentLegend,
    Tag,
    WorkTrend,
  ],
  selector: 'qs-route-details-page',
  styleUrl: './route-details.scss',
  templateUrl: './route-details.html',
})
export class RouteDetailsPage {
  private readonly catalog = inject(ROUTE_CATALOG);
  private readonly router = inject(Router);
  private readonly rides = inject(RIDE_STORE);
  private readonly clock = inject(CLOCK);
  private readonly board = inject(LEADERBOARD);
  private readonly lookCatalog = inject(LOOK_CATALOG);
  private readonly rider = inject(RIDER_STORE).current;

  /** The route's ID, from the address. */
  readonly id = input.required<string>();

  protected readonly route = signal<Route | null>(null);
  /** The rider's best on the route, as it is shown; `null` when they have none. */
  protected readonly best = signal<{ readonly kj: string; readonly set: string } | null>(null);
  /**
   * The rider's rides on the route, oldest first, as a trend and a list; `null` when they have
   * none. Only the latest rides are shown, so the page stays light however often a route is
   * ridden; `total` is how many there are.
   */
  protected readonly progress = signal<{
    readonly rides: readonly (TrendRide & { readonly kj: string })[];
    readonly trend: ReturnType<typeof workTrend>;
    readonly total: number;
  } | null>(null);
  /** The route's leaderboard, first place first; empty when nobody has finished the route. */
  protected readonly leaders = signal<readonly LeaderboardRow[]>([]);
  /** Whether the routes could not be read. */
  protected readonly failed = signal(false);

  protected readonly view = computed(() => {
    const route = this.route();
    if (!route) return null;
    const summary = routeSummary(route);
    const timeline = RouteTimeline.of(route);
    return {
      route,
      summary,
      bars: timeline.entries,
      parts: timeline.parts.map((part) => ({ ...part, time: formatClock(part.start) })),
      profile: `${summary.profile}. Target resistance from ${summary.lowest} to ${summary.highest}.`,
    };
  });

  constructor() {
    effect(() => void this.load(this.id()));
  }

  protected async load(id: string): Promise<void> {
    this.failed.set(false);
    this.route.set(null);
    this.best.set(null);
    this.progress.set(null);
    this.leaders.set([]);
    try {
      const rider = this.rider();
      const [route, onRoute, leaders, looks] = await Promise.all([
        this.catalog.get(id),
        // A device whose rides cannot be read still shows the route, with no best.
        rider ? this.rides.listOnRoute(rider.id, id).catch(() => []) : [],
        this.board.forRoute(id).catch(() => []),
        // Portraits without their looks' colours are still portraits.
        this.lookCatalog.list().catch((): Look[] => []),
      ]);
      // The rider may have moved on to another route while this one was read.
      if (id !== this.id()) return;
      const now = this.clock.now();
      this.leaders.set(
        leaders.map((entry) => ({
          place: ordinal(entry.place),
          name: entry.rider.name,
          day: formatRideShortDay(entry.best.startedAt, now),
          kj: entry.best.summary.workEnergyKj.toFixed(1),
          you: entry.rider.id === rider?.id,
          helmet: resolveLook(entry.rider, looks)?.helmet,
          kit: resolveLook(entry.rider, looks)?.kit,
        })),
      );
      const best = bestOf(onRoute);
      if (onRoute.length) {
        // Newest first from the store: keep the latest, then turn them oldest first.
        const rides = onRoute
          .slice(0, RIDES_SHOWN)
          .reverse()
          .map((ride) => ({
            day: formatRideShortDay(ride.startedAt, now),
            workEnergyKj: ride.summary.workEnergyKj,
            kj: ride.summary.workEnergyKj.toFixed(1),
            endedEarly: ride.summary.endedEarly,
            best: ride.id === best?.id,
          }));
        this.progress.set({ rides, trend: workTrend(rides), total: onRoute.length });
      }
      if (best)
        this.best.set({
          kj: best.summary.workEnergyKj.toFixed(1),
          set: formatRideDay(best.startedAt),
        });
      // An address for a route Quest does not ship is not found; the address stays as asked.
      if (route) this.route.set(route);
      else await this.router.navigateByUrl('/not-found', { skipLocationChange: true });
    } catch {
      this.failed.set(true);
    }
  }
}
