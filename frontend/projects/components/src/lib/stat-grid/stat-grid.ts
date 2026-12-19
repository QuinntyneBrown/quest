import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** One number of a ride, with its name and its unit. */
export interface Stat {
  readonly label: string;
  readonly value: string;
  readonly unit?: string;
  /** A few words under the number, such as "of 30:00". */
  readonly note?: string;
}

/** A ride's numbers as tiles: each a name, a number and its unit. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'qs-stat-grid',
  styleUrl: './stat-grid.scss',
  templateUrl: './stat-grid.html',
})
export class StatGrid {
  readonly stats = input.required<readonly Stat[]>();
}
