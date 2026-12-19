import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icon-paths';

/**
 * A page with nothing to show: an icon, the page's heading, a sentence and the way on. The text
 * is the default content; the actions go in `[slot=actions]`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'empty',
    '[class.empty--error]': "tone() === 'error'",
    '[class.empty--compact]': 'compact()',
  },
  imports: [Icon],
  selector: 'qs-empty',
  styleUrl: './empty.scss',
  templateUrl: './empty.html',
})
export class Empty {
  readonly icon = input.required<IconName>();
  readonly heading = input.required<string>();
  /** `h1` when this is the page's heading; `p` under a page that has its own. */
  readonly headingLevel = input<'h1' | 'p'>('h1');
  /** `error` when something went wrong. The words say so; the colour only supports them. */
  readonly tone = input<'default' | 'error'>('default');
  /** Less room around it, for a list that is empty and not a whole page. */
  readonly compact = input(false);
}
