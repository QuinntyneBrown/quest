import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { provideBikeLink } from '@quest/domain/bluetooth';
import { BikeSession } from './bike-session';

/**
 * The ride flow: ride setup and, as they are built, the ride and its summary. It provides the
 * bike link and the session that owns it. They are the component's own providers, not the
 * route's: a route's providers live as long as the app, a component's go when the rider leaves,
 * and so the link is released then.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  providers: [provideBikeLink(), BikeSession],
  selector: 'qs-ride-flow',
  styleUrl: './ride-flow.scss',
  templateUrl: './ride-flow.html',
})
export class RideFlow {
  constructor() {
    // The session starts with the flow, whether or not a page asks for it.
    inject(BikeSession);
  }
}
