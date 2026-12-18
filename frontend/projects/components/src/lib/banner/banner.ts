import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icon-paths';

/**
 * A notice across the page, under the header: a heading, and a sentence as its content. It is a
 * status, so a screen reader hears it without focus moving. The icon and the words carry the
 * tone; the colour only supports them.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'alert alert--warning banner', role: 'status' },
  imports: [Icon],
  selector: 'qs-banner',
  styleUrl: './banner.scss',
  templateUrl: './banner.html',
})
export class Banner {
  readonly icon = input.required<IconName>();
  readonly heading = input.required<string>();
}
