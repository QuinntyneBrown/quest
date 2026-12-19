import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** One bar of a profile: a stretch of the ride. */
export interface ProfileBar {
  readonly kind: 'warm-up' | 'work' | 'recovery' | 'cool-down';
  /** The second of the ride it starts at. */
  readonly start: number;
  readonly seconds: number;
  /** From 1 to 32: the height of the bar. */
  readonly targetResistance: number;
}

/** The highest target resistance: a bar that tall fills the profile. */
const FULL_HEIGHT = 32;
/** The gap between two bars, as a share of the profile's width. */
const GAP = 0.004;
let profiles = 0;

/**
 * A route drawn as bars: each bar's width is its time and its height its target resistance.
 * Work bars are hatched as well as coloured, so they never rely on colour. It is one picture
 * to assistive technology, named by `label`, which says the segments in words.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'profile' },
  selector: 'qs-route-profile',
  styleUrl: './route-profile.scss',
  templateUrl: './route-profile.html',
})
export class RouteProfile {
  readonly bars = input.required<readonly ProfileBar[]>();
  /** The profile in words. */
  readonly label = input.required<string>();

  protected readonly fullHeight = FULL_HEIGHT;
  /** The hatch pattern's ID, unique on the page: an SVG pattern is found by ID. */
  protected readonly hatchId = `profile-hatch-${profiles++}`;

  /** The length of the ride: the width of the drawing, in seconds. */
  protected readonly length = computed(() =>
    this.bars().reduce((end, bar) => Math.max(end, bar.start + bar.seconds), 0),
  );
  protected readonly gap = computed(() => this.length() * GAP);
}
