import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * The live stats of a ride: power, cadence and output, each a number with its unit. The watts
 * are rounded to whole numbers and the output to a tenth of a kilojoule, for display only.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'live-stats cockpit-panel' },
  selector: 'qs-live-stats',
  styleUrl: './live-stats.scss',
  templateUrl: './live-stats.html',
})
export class LiveStats {
  /** The estimated power, in watts. */
  readonly watts = input.required<number>();
  /** The cadence, in rpm. */
  readonly cadence = input.required<number>();
  /** The output of the ride so far, in joules. */
  readonly outputJoules = input.required<number>();

  protected readonly power = computed(() => Math.round(this.watts()));
  protected readonly output = computed(() => (this.outputJoules() / 1000).toFixed(1));
}
