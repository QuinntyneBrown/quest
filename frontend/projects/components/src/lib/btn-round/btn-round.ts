import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icon-paths';

/**
 * The round button of the cockpit, holding an icon alone, as Pause does. It sits on the
 * `<button>` itself; give it an `aria-label`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'btn-round', '[class.btn-round--compact]': 'compact()' },
  imports: [Icon],
  selector: 'button[qs-btn-round]',
  styleUrl: './btn-round.scss',
  templateUrl: './btn-round.html',
})
export class BtnRound {
  readonly compact = input(false);
  readonly icon = input.required<IconName>();
}
