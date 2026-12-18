import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icon-paths';

/**
 * A page with nothing to show: an icon, the page's heading, a sentence and the way on. The text
 * is the default content; the actions go in `[slot=actions]`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'empty' },
  imports: [Icon],
  selector: 'qs-empty',
  styleUrl: './empty.scss',
  templateUrl: './empty.html',
})
export class Empty {
  readonly icon = input.required<IconName>();
  readonly heading = input.required<string>();
}
