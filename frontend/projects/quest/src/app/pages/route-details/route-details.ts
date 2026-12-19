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
import { ROUTE_CATALOG, type Route } from '@quest/api';
import { BackLink } from '@quest/components/back-link';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { Panel } from '@quest/components/panel';
import { ProfileAxis } from '@quest/components/profile-axis';
import { RouteProfile } from '@quest/components/route-profile';
import { SegmentLegend } from '@quest/components/segment-legend';
import { RouteTimeline, formatClock, routeSummary } from '@quest/domain/engine';

/** Route details: what a route asks, segment by segment, and the way to ride it. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BackLink,
    Btn,
    Empty,
    Icon,
    Panel,
    ProfileAxis,
    RouteProfile,
    RouterLink,
    SegmentLegend,
  ],
  selector: 'qs-route-details-page',
  styleUrl: './route-details.scss',
  templateUrl: './route-details.html',
})
export class RouteDetailsPage {
  private readonly catalog = inject(ROUTE_CATALOG);
  private readonly router = inject(Router);

  /** The route's ID, from the address. */
  readonly id = input.required<string>();

  protected readonly route = signal<Route | null>(null);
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
    try {
      const route = await this.catalog.get(id);
      // An address for a route Quest does not ship is not found; the address stays as asked.
      if (route) this.route.set(route);
      else await this.router.navigateByUrl('/not-found', { skipLocationChange: true });
    } catch {
      this.failed.set(true);
    }
  }
}
