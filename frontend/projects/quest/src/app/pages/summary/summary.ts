import { Location } from '@angular/common';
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
  type ClosedRide,
  LEADERBOARD,
  type LeaderboardEntry,
  RIDER_STORE,
  RIDE_STORE,
  ROUTE_CATALOG,
  SCENERY_CATALOG,
  type RideSample,
  type Route,
  type Scenery,
} from '@quest/api';
import { BackLink } from '@quest/components/back-link';
import { Btn } from '@quest/components/btn';
import { Empty } from '@quest/components/empty';
import { Icon } from '@quest/components/icon';
import { Panel } from '@quest/components/panel';
import { PowerChart } from '@quest/components/power-chart';
import { SegmentLegend } from '@quest/components/segment-legend';
import { type Stat, StatGrid } from '@quest/components/stat-grid';
import { SummaryHero } from '@quest/components/summary-hero';
import { RouteTimeline, formatClock } from '@quest/domain/engine';
import {
  type RideStanding,
  chartAxis,
  formatIntensity,
  formatRideDate,
  formatRideDay,
  ordinal,
  powerChart,
  summarize,
} from '@quest/domain/rides';

/** Everything the summary shows of one ride, once it has been read. */
interface Loaded {
  readonly ride: ClosedRide;
  /** The route ridden; `null` when Quest no longer ships it. */
  readonly route: Route | null;
  readonly samples: readonly RideSample[];
  /** The scenery ridden through; `null` for a ride with none, or one no longer shipped. */
  readonly scenery: Scenery | null;
  readonly standing: RideStanding;
  /** The rider's place on the route's leaderboard now; `null` when they are not on it. */
  readonly place: number | null;
  /** Their place before this ride; `null` when they were not on it. */
  readonly placeBefore: number | null;
  /** How many riders are on the leaderboard now. */
  readonly ranked: number;
}

/** "3 May": a day without its year, for a sentence. */
const shortDay = (startedAt: number) => formatRideDay(startedAt).split(' ').slice(1, 3).join(' ');

/**
 * The ride summary: what a ride came to. Straight after a ride it says how the ride stands
 * against the best and offers to ride again; opened from the history it is the same summary,
 * read-only, with the way back. It shows the current rider's rides alone.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    BackLink,
    Btn,
    Empty,
    Icon,
    Panel,
    PowerChart,
    RouterLink,
    SegmentLegend,
    StatGrid,
    SummaryHero,
  ],
  selector: 'qs-summary-page',
  styleUrl: './summary.scss',
  templateUrl: './summary.html',
})
export class SummaryPage {
  private readonly rides = inject(RIDE_STORE);
  private readonly board = inject(LEADERBOARD);
  private readonly catalog = inject(ROUTE_CATALOG);
  private readonly sceneries = inject(SCENERY_CATALOG);
  private readonly rider = inject(RIDER_STORE).current;
  private readonly router = inject(Router);

  /** The ride's ID, from the address. */
  readonly id = input.required<string>();

  /** Whether the rider has just ridden this ride, and did not open it from the history. */
  protected readonly justRidden =
    (inject(Location).getState() as { justRidden?: boolean } | null)?.justRidden === true;
  protected readonly loaded = signal<Loaded | null>(null);
  /** Whether the ride could not be read. */
  protected readonly failed = signal(false);

  protected readonly view = computed(() => {
    const loaded = this.loaded();
    if (!loaded) return null;
    const { ride, route, samples, scenery } = loaded;
    const { summary } = ride;
    const name = route?.name ?? ride.routeId;
    const timeline = route ? RouteTimeline.of(route) : null;
    const length = timeline?.length ?? summary.duration;
    const chart = powerChart(samples, length);
    const stats: Stat[] = [
      { label: 'Output', value: summary.outputKj.toFixed(1), unit: 'kJ' },
      {
        label: 'Duration',
        value: formatClock(summary.duration),
        note: summary.endedEarly && timeline ? 'of ' + formatClock(length) : undefined,
      },
      {
        label: 'Laps',
        value: timeline ? `${summary.lapsFinished} of ${timeline.laps}` : `${summary.lapsFinished}`,
      },
      { label: 'Average power', value: `${Math.round(summary.averagePower)}`, unit: 'W' },
      { label: 'Max power', value: `${Math.round(summary.maxPower)}`, unit: 'W' },
      { label: 'Average cadence', value: `${Math.round(summary.averageCadence)}`, unit: 'rpm' },
      { label: 'Max cadence', value: `${Math.round(summary.maxCadence)}`, unit: 'rpm' },
    ];
    return {
      ride,
      name,
      routeId: route?.id ?? null,
      hero: this.hero(loaded, name),
      stats,
      chart,
      axis: chartAxis(length).map((second) => formatClock(second)),
      photo: scenery?.thumbnail ?? '',
      meta: [
        name,
        ...(scenery ? [scenery.name] : []),
        formatIntensity(summary.intensity),
        // The day in full with its time, whenever the summary is read.
        `${formatRideDay(ride.startedAt)}, ${formatRideDate(ride.startedAt, ride.startedAt).split(', ')[1]}`,
      ].join(' · '),
    };
  });

  constructor() {
    effect(() => void this.load(this.id()));
  }

  protected async load(id: string): Promise<void> {
    this.failed.set(false);
    this.loaded.set(null);
    try {
      const ride = await this.rides.get(id);
      // A ride that is not on the device, is still being ridden, or is another rider's is not
      // found; the address stays as asked.
      if (!ride || ride.status !== 'closed' || ride.riderId !== this.rider()?.id) {
        await this.router.navigateByUrl('/not-found', { skipLocationChange: true });
        return;
      }
      // A leaderboard that cannot be read names no place; the ride is still shown.
      const noBoard = (): LeaderboardEntry[] => [];
      const [route, samples, onRoute, board, before, sceneries] = await Promise.all([
        this.catalog.get(ride.routeId),
        this.rides.samples(id),
        this.rides.listOnRoute(ride.riderId, ride.routeId),
        this.board.forRoute(ride.routeId).catch(noBoard),
        this.board.forRoute(ride.routeId, { excludingRideId: id }).catch(noBoard),
        // A summary without its scenery's name and picture is still the ride's summary.
        this.sceneries.list().catch((): Scenery[] => []),
      ]);
      if (id !== this.id()) return;
      const placeIn = (entries: LeaderboardEntry[]) =>
        entries.find((entry) => entry.rider.id === ride.riderId)?.place ?? null;
      this.loaded.set({
        ride,
        route,
        samples,
        scenery: sceneries.find((scenery) => scenery.id === ride.sceneryId) ?? null,
        standing: summarize(ride, onRoute),
        place: placeIn(board),
        placeBefore: placeIn(before),
        ranked: board.length,
      });
    } catch {
      this.failed.set(true);
    }
  }

  /** The words of the hero: straight after the ride its outcome, later where the ride stands. */
  private hero({ ride, standing, place, placeBefore, ranked }: Loaded, name: string) {
    // A place among riders is worth saying only when there is more than one of them.
    const among = place && ranked > 1 ? `${ordinal(place)} of ${ranked}` : null;
    const { summary } = ride;
    const kicker = !this.justRidden
      ? `${name} · ${formatRideDay(ride.startedAt).split(' ').slice(0, 3).join(' ')}`
      : summary.endedEarly
        ? `${name} · ended early at ${formatClock(summary.duration)}`
        : `${name} · finished`;
    const offBest = (gapKj: number, best: ClosedRide) =>
      gapKj.toFixed(1) === '0.0'
        ? `Level with your best of ${best.summary.workEnergyKj.toFixed(1)} kJ, set on ${shortDay(best.startedAt)}.`
        : `${gapKj.toFixed(1)} kJ off your best of ${best.summary.workEnergyKj.toFixed(1)} kJ, set on ${shortDay(best.startedAt)}.`;
    if (standing.outcome === 'ended-early')
      return {
        kicker,
        heading: 'Ride saved',
        line: 'A ride ended early is kept, but it can never become your best.',
        best: false,
      };
    if (!this.justRidden) {
      // Looked back on, a ride is told against the best as it stands today.
      if (standing.isBest || !standing.best)
        return {
          kicker,
          heading: 'Personal best',
          line: among
            ? `Your best on ${name}, and ${among} on this device.`
            : `Your best on ${name}.`,
          best: false,
        };
      const gap = standing.best.summary.workEnergyKj - summary.workEnergyKj;
      return { kicker, heading: 'Ride complete', line: offBest(gap, standing.best), best: false };
    }
    if (standing.outcome === 'first-ride')
      return {
        kicker,
        heading: 'New personal best!',
        line:
          `Your first ride on ${name} sets the mark to beat.` +
          (among ? ` You are ${among} on this route.` : ''),
        best: true,
      };
    if (standing.outcome === 'new-best')
      return {
        kicker,
        heading: 'New personal best!',
        line: `${standing.marginKj.toFixed(1)} kJ more than your best of ${shortDay(standing.previous.startedAt)}.`,
        best: true,
        // The new best moved the rider up the leaderboard: say where to.
        place:
          place && placeBefore && place < placeBefore
            ? `You’re now ${ordinal(place)} on ${name}`
            : '',
      };
    return {
      kicker,
      heading: 'Ride complete',
      line: offBest(standing.gapKj, standing.previous),
      best: false,
    };
  }
}
