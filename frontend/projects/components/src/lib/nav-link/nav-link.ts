import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icon-paths';

/**
 * A link of the primary navigation: an icon and its label. It sits on the anchor itself, so the
 * app adds the router's directives to the same element. On a phone the label is hidden from
 * sight only and still names the link.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'nav-link' },
  imports: [Icon],
  selector: 'a[qs-nav-link]',
  styleUrl: './nav-link.scss',
  templateUrl: './nav-link.html',
})
export class NavLink {
  readonly icon = input.required<IconName>();
}
