import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A ride's dot, in the chart's own units. */
export interface WorkTrendDot {
  readonly x: number;
  readonly y: number;
  /** `best` is larger and labelled; `early` is hollow: neither is told by colour alone. */
  readonly kind: 'ride' | 'best' | 'early';
}

/**
 * The rider's work energy on a route, ride by ride. The best carries a larger dot and a "PB"
 * label; a ride that ended early is drawn hollow, off the line. The whole picture is said in
 * words by `words`, which lists every ride.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'qs-work-trend',
  styleUrl: './work-trend.scss',
  templateUrl: './work-trend.html',
})
export class WorkTrend {
  readonly dots = input.required<readonly WorkTrendDot[]>();
  /** The line through the rides that count, as polyline points. */
  readonly line = input.required<string>();
  /** Where the "PB" label goes; `null` with no best. */
  readonly label = input.required<{ readonly x: number; readonly y: number } | null>();
  /** The trend in words. */
  readonly words = input.required<string>();
  readonly width = input(320);
  readonly height = input(96);
}
