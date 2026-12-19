/** One ride of a trend: when it was, in words, and its work energy. */
export interface TrendRide {
  /** The day, as the list and the text alternative say it: "8 Apr". */
  readonly day: string;
  readonly workEnergyKj: number;
  readonly endedEarly: boolean;
  /** Whether it is the rider's best on the route. */
  readonly best: boolean;
}

/** A ride's dot on the trend, in the chart's own units. */
export interface TrendDot {
  readonly x: number;
  readonly y: number;
  readonly kind: 'ride' | 'best' | 'early';
}

/** A trend of work energy by ride, ready to draw. */
export interface WorkTrendShape {
  readonly dots: readonly TrendDot[];
  /** The line through the rides that count, as SVG polyline points; empty with fewer than two. */
  readonly line: string;
  /** Where the "PB" label goes, over the best's dot; `null` with no best. */
  readonly label: { readonly x: number; readonly y: number } | null;
  /** The trend in words: every ride, oldest to newest. */
  readonly words: string;
}

export const TREND_WIDTH = 320;
export const TREND_HEIGHT = 96;
/** The margins the dots keep from the sides, and the band the counted rides are drawn in. */
const SIDE = 12;
const TOP = 30;
const BOTTOM = 66;
/** A ride that ended early sits here, on the floor: it is not on the scale. */
const FLOOR = 88;
const round = (n: number) => Math.round(n * 10) / 10;

/**
 * Lays out the rider's rides on a route, oldest to newest, as a trend of work energy. The
 * scale is taken from the rides that count: the most work energy at the top of the band, the
 * least at the bottom. A ride that ended early is not on the scale; it sits on the floor,
 * apart from the line. Rides are spaced evenly, since it is their order that matters.
 */
export function workTrend(rides: readonly TrendRide[]): WorkTrendShape {
  const counted = rides.filter((ride) => !ride.endedEarly).map((ride) => ride.workEnergyKj);
  const most = Math.max(...counted);
  const least = Math.min(...counted);
  const x = (index: number) =>
    rides.length === 1
      ? TREND_WIDTH / 2
      : round(SIDE + (index * (TREND_WIDTH - 2 * SIDE)) / (rides.length - 1));
  const y = (kj: number) =>
    most === least
      ? (TOP + BOTTOM) / 2
      : round(TOP + ((most - kj) / (most - least)) * (BOTTOM - TOP));
  const dots = rides.map((ride, index): TrendDot => ({
    x: x(index),
    y: ride.endedEarly ? FLOOR : y(ride.workEnergyKj),
    kind: ride.endedEarly ? 'early' : ride.best ? 'best' : 'ride',
  }));
  const onLine = dots.filter((dot) => dot.kind !== 'early');
  const best = dots.find((dot) => dot.kind === 'best');
  return {
    dots,
    line: onLine.length > 1 ? onLine.map((dot) => `${dot.x},${dot.y}`).join(' ') : '',
    label: best ? { x: best.x, y: best.y - 12 } : null,
    words:
      'Work energy by ride, oldest to newest: ' +
      rides
        .map(
          (ride) =>
            `${ride.day} ${ride.workEnergyKj.toFixed(1)} kJ` +
            (ride.endedEarly ? ' ended early' : ride.best ? ' best' : ''),
        )
        .join(', '),
  };
}
