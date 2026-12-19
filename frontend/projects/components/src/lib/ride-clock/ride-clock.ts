import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * The ride clock: the time ridden, large, and the time left under it. It is a timer to assistive
 * technology, named with both times; a timer is not announced at every tick.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ride-clock cockpit-panel',
    role: 'timer',
    '[attr.aria-label]': "'Ride time ' + elapsed() + ', ' + left() + ' left'",
  },
  selector: 'qs-ride-clock',
  styleUrl: './ride-clock.scss',
  templateUrl: './ride-clock.html',
})
export class RideClock {
  /** The time ridden, as a clock: "14:28". */
  readonly elapsed = input.required<string>();
  /** The time left in the ride, as a clock. */
  readonly left = input.required<string>();
}
