import type { RideSample, SegmentKind } from '@quest/api';

/** The chart's own units: it is stretched to its box, so only the proportions matter. */
export const CHART_WIDTH = 600;
export const CHART_HEIGHT = 160;
/** The most points the line is drawn with, however long the ride. */
const MAX_POINTS = 240;

/** A stretch of the chart ridden in one segment. */
export interface PowerBand {
  readonly kind: SegmentKind;
  readonly x: number;
  readonly width: number;
}

/** A ride's power, ready to draw. */
export interface PowerChartShape {
  /** The segments ridden, in order, as bands behind the line. */
  readonly bands: readonly PowerBand[];
  /** The line of power, as an SVG path; empty for a ride with no samples. */
  readonly line: string;
  /** The chart in words: the average power in each kind of segment ridden. */
  readonly label: string;
}

const KIND_WORDS: Record<SegmentKind, string> = {
  'warm-up': 'the warm-up',
  work: 'Work segments',
  recovery: 'recoveries',
  'cool-down': 'the cool-down',
};
const ORDER: SegmentKind[] = ['warm-up', 'work', 'recovery', 'cool-down'];
const round = (n: number) => Math.round(n * 10) / 10;

/**
 * Turns a ride's samples into the shape of its power chart. `length` is the whole length the
 * chart stands for, in seconds: the route's, so a ride ended early stops part of the way
 * along. The line averages the samples into at most 240 points, so an hour's ride draws as
 * lightly as a short one.
 */
export function powerChart(samples: readonly RideSample[], length: number): PowerChartShape {
  const span = Math.max(
    length,
    samples.reduce((last, sample) => Math.max(last, sample.t), 0),
    1,
  );
  const x = (second: number) => round((second / span) * CHART_WIDTH);

  const bands: PowerBand[] = [];
  let open: { kind: SegmentKind; segment: number; from: number; to: number } | null = null;
  const close = () => {
    if (open)
      bands.push({ kind: open.kind, x: x(open.from), width: round(x(open.to) - x(open.from)) });
  };
  for (const sample of samples) {
    if (open && open.segment === sample.segment) open.to = sample.t;
    else {
      close();
      open = { kind: sample.kind, segment: sample.segment, from: sample.t - 1, to: sample.t };
    }
  }
  close();

  const peak = Math.max(1, ...samples.map((sample) => sample.watts));
  // The top tenth is left clear so the line never touches the edge.
  const y = (watts: number) => round(CHART_HEIGHT - (watts / peak) * CHART_HEIGHT * 0.9);
  const step = Math.max(1, Math.ceil(samples.length / MAX_POINTS));
  const points: string[] = [];
  for (let from = 0; from < samples.length; from += step) {
    const bucket = samples.slice(from, from + step);
    const watts = bucket.reduce((sum, sample) => sum + sample.watts, 0) / bucket.length;
    points.push(`${x(bucket[bucket.length - 1].t)},${y(watts)}`);
  }
  const line = points.length
    ? `M${x(samples[0].t - 1)},${y(samples[0].watts)} L${points.join(' L')}`
    : '';

  const parts = ORDER.flatMap((kind) => {
    const ofKind = samples.filter((sample) => sample.kind === kind);
    if (!ofKind.length) return [];
    const watts = ofKind.reduce((sum, sample) => sum + sample.watts, 0) / ofKind.length;
    return [`about ${Math.round(watts)} W in ${KIND_WORDS[kind]}`];
  });
  const label = parts.length
    ? `Power across the ride: ${parts.join(', ')}.`
    : 'Power across the ride: no power was recorded.';
  return { bands, line, label };
}

/** Four times along the chart's axis, from the start to `length` seconds. */
export function chartAxis(length: number): number[] {
  return [0, 1, 2, 3].map((part) => Math.round((length * part) / 3));
}
