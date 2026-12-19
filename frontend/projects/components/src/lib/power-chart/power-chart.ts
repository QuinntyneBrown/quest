import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import type { SegmentKind } from '@quest/api';

/** A stretch of the chart ridden in one segment, in the chart's own units. */
export interface PowerChartBand {
  readonly kind: SegmentKind;
  readonly x: number;
  readonly width: number;
}

/**
 * A ride's power from its start to its end, drawn over bands that show the segment ridden. The
 * picture is said in words by `label`; the bands' kinds are named by the legend beside the
 * chart, and each band carries its kind for the eye by colour and for a test by `data-kind`.
 * The times along the axis are outside the picture, so they stay sharp when it is stretched.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'qs-power-chart',
  styleUrl: './power-chart.scss',
  templateUrl: './power-chart.html',
})
export class PowerChart {
  readonly bands = input.required<readonly PowerChartBand[]>();
  /** The line of power, as an SVG path in a box `width` by `height`. */
  readonly line = input.required<string>();
  /** The chart in words. */
  readonly label = input.required<string>();
  /** The times along the axis, from the start to the end. */
  readonly axis = input.required<readonly string[]>();
  readonly width = input(600);
  readonly height = input(160);
}
