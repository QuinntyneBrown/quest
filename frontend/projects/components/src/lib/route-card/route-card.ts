import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { type ProfileBar, RouteProfile } from '../route-profile/route-profile';

/**
 * A route to choose: its name, its length and laps, and its profile. It sits on the `<a>`
 * itself, so the app adds the router's directives. The card's content is its foot: what the
 * rider has done on the route.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'route-card', '[class.route-card--feature]': 'feature()' },
  imports: [Icon, RouteProfile],
  selector: 'a[qs-route-card]',
  styleUrl: './route-card.scss',
  templateUrl: './route-card.html',
})
export class RouteCard {
  readonly name = input.required<string>();
  readonly minutes = input.required<number>();
  readonly laps = input.required<number>();
  readonly bars = input.required<readonly ProfileBar[]>();
  /** The profile in words. */
  readonly profileLabel = input.required<string>();
  /** Shown on the featured card only. */
  readonly description = input('');
  /** The larger card for the route ridden last. */
  readonly feature = input(false);
}
