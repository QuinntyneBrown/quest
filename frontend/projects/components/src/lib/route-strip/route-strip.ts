import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { ProfileBar } from '../route-profile/route-profile';

const percent = (share: number) => (share * 100).toFixed(3) + '%';

/**
 * The whole ride as a thin strip across the top of the ride screen, each segment in its kind's
 * colour, with a marker where the rider is; what is ridden is dimmed. It is one picture, named
 * by `label`, which says the progress in words.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'route-strip' },
  selector: 'qs-route-strip',
  styleUrl: './route-strip.scss',
  templateUrl: './route-strip.html',
})
export class RouteStrip {
  readonly bars = input.required<readonly ProfileBar[]>();
  /** The seconds ridden. */
  readonly elapsed = input.required<number>();
  /** The progress in words, such as "Ride progress: 14:28 of 30:00". */
  readonly label = input.required<string>();

  private readonly length = computed(
    () => this.bars().reduce((end, bar) => Math.max(end, bar.start + bar.seconds), 0) || 1,
  );

  protected readonly drawn = computed(() => {
    const length = this.length();
    return this.bars().map((bar) => ({
      kind: bar.kind,
      start: bar.start,
      end: bar.start + bar.seconds,
      x: percent(bar.start / length),
      width: percent(Math.max(bar.seconds / length - 0.001, bar.seconds / length / 2)),
    }));
  });

  protected readonly at = computed(() => percent(Math.min(1, this.elapsed() / this.length())));
}
