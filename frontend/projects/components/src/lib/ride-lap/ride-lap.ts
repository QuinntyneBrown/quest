import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Where the rider is among the laps, such as "Lap 2 of 3", over the route's name. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ride-lap cockpit-panel' },
  selector: 'qs-ride-lap',
  styleUrl: './ride-lap.scss',
  templateUrl: './ride-lap.html',
})
export class RideLap {
  readonly lap = input.required<string>();
  readonly route = input.required<string>();
}
