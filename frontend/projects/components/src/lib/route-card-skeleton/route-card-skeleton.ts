import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The outline of a route card while the routes are read. It says nothing to a screen reader. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'route-card', 'aria-hidden': 'true' },
  selector: 'qs-route-card-skeleton',
  styleUrl: './route-card-skeleton.scss',
  templateUrl: './route-card-skeleton.html',
})
export class RouteCardSkeleton {}
