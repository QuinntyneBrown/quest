import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RiderAvatar } from '../rider-avatar/rider-avatar';

/**
 * A rider to choose on the riders page, or the card that adds one. It sits on the `<button>`
 * itself, and the button's content is the rider's name.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'rider-card',
    '[class.rider-card--add]': 'add()',
    '[attr.aria-current]': "current() ? 'true' : null",
  },
  imports: [RiderAvatar],
  selector: 'button[qs-rider-card]',
  styleUrl: './rider-card.scss',
  templateUrl: './rider-card.html',
})
export class RiderCard {
  /** A line under the name, such as when the rider last rode. */
  readonly meta = input('');
  /** The rider chosen last. Assistive technology hears it; the outline shows it. */
  readonly current = input(false);
  /** The card that adds a rider. */
  readonly add = input(false);
  /** The colours of the rider's look, for the portrait. */
  readonly helmet = input('');
  readonly kit = input('');
}
