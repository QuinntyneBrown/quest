import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** A stretch of the ride on the ruler: its name and the time it starts, such as "Lap 2", "11:40". */
export interface ProfileAxisPart {
  readonly label: string;
  /** The second of the ride it starts at. */
  readonly start: number;
  readonly seconds: number;
  /** The start written as a clock. */
  readonly time: string;
}

/**
 * The lap ruler under a large profile: the warm-up, each lap and the cool-down, each marked
 * where it starts. It repeats what the profile's name says in words, so it is hidden from
 * assistive technology.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'profile-axis', 'aria-hidden': 'true' },
  selector: 'qs-profile-axis',
  styleUrl: './profile-axis.scss',
  templateUrl: './profile-axis.html',
})
export class ProfileAxis {
  readonly parts = input.required<readonly ProfileAxisPart[]>();

  protected readonly drawn = computed(() => {
    const parts = this.parts();
    const length = parts.reduce((end, part) => Math.max(end, part.start + part.seconds), 0) || 1;
    return parts.map((part, index) => {
      const x = ((part.start / length) * 100).toFixed(3) + '%';
      // The last part's words end at the ruler's end, so they are never cut off.
      const last = index > 0 && index === parts.length - 1;
      return { ...part, x, last, textX: last ? '100%' : x };
    });
  });
}
