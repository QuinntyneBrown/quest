import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** The length of the ring's circle, for a radius of 50. */
const CIRCUMFERENCE = 314;

/**
 * Time running out, as a ring that empties around the time left. It is a timer to assistive
 * technology, named by `label`; the ring itself is decoration.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'countdown-ring', role: 'timer', '[attr.aria-label]': 'label()' },
  selector: 'qs-countdown-ring',
  styleUrl: './countdown-ring.scss',
  templateUrl: './countdown-ring.html',
})
export class CountdownRing {
  /** The share of the time still left, from 1 down to 0. */
  readonly share = input.required<number>();
  /** The time left, as a clock: "0:47". */
  readonly time = input.required<string>();
  /** The time left in words, such as "47 seconds left to reconnect". */
  readonly label = input.required<string>();

  protected readonly dash = computed(
    () => `${Math.round(Math.min(1, Math.max(0, this.share())) * CIRCUMFERENCE)} ${CIRCUMFERENCE}`,
  );
}
