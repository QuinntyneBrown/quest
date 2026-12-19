import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ICON_PATHS } from '../icon/icon-paths';

/** One bar of a profile: a stretch of the ride. */
export interface ProfileBar {
  readonly kind: 'warm-up' | 'work' | 'recovery' | 'cool-down';
  /** The second of the ride it starts at. */
  readonly start: number;
  readonly seconds: number;
  /** From 1 to 32: the height of the bar. */
  readonly targetResistance: number;
}

/** The highest target resistance: a bar that tall fills the height given to bars. */
const HIGHEST = 32;
/** The gap between two bars, as a percentage of the profile's width. */
const GAP = 0.35;
/** In the large profile the bars leave room above them for their numbers. */
const LARGE_BAR_SHARE = 0.84;
let profiles = 0;

const percent = (share: number) => (share * 100).toFixed(3) + '%';

/**
 * A route drawn as bars: each bar's width is its time and its height its target resistance.
 * Work bars are hatched as well as coloured, so they never rely on colour. The large profile
 * prints each bar's target resistance over it and the kind's icon inside it, where there is
 * room. It is one picture to assistive technology, named by `label`, which says the segments in
 * words.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'profile', '[class.profile--lg]': "size() === 'lg'" },
  selector: 'qs-route-profile',
  styleUrl: './route-profile.scss',
  templateUrl: './route-profile.html',
})
export class RouteProfile {
  readonly bars = input.required<readonly ProfileBar[]>();
  /** The profile in words. */
  readonly label = input.required<string>();
  readonly size = input<'sm' | 'lg'>('sm');

  /** The hatch pattern's ID, unique on the page: an SVG pattern is found by ID. */
  protected readonly hatchId = `profile-hatch-${profiles++}`;

  /** Where each bar is drawn, as percentages of the picture. */
  protected readonly drawn = computed(() => {
    const bars = this.bars();
    const length = bars.reduce((end, bar) => Math.max(end, bar.start + bar.seconds), 0) || 1;
    const share = this.size() === 'lg' ? LARGE_BAR_SHARE : 1;
    return bars.map((bar) => {
      const height = (bar.targetResistance / HIGHEST) * share;
      const width = bar.seconds / length;
      return {
        kind: bar.kind,
        start: bar.start,
        target: bar.targetResistance,
        icon: ICON_PATHS[bar.kind],
        x: percent(bar.start / length),
        middle: percent(bar.start / length + width / 2),
        y: percent(1 - height),
        width: percent(Math.max(width - GAP / 100, width / 2)),
        height: percent(height),
      };
    });
  });
}
