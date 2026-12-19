import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { RiderAvatar } from '../rider-avatar/rider-avatar';

/** One rider's row on a leaderboard. */
export interface LeaderboardRow {
  /** The place in words: "1st". */
  readonly place: string;
  /** The rider's name. It is data, rendered as text. */
  readonly name: string;
  /** The day the best was set: "9 May". */
  readonly day: string;
  /** The best's work energy, in kJ, as shown: "196.4". */
  readonly kj: string;
  /** Whether this is the rider who is looking. */
  readonly you: boolean;
  /** The colours of the rider's look, for the portrait; none when the looks are not known. */
  readonly helmet?: string;
  readonly kit?: string;
}

/**
 * A route's leaderboard: each rider once, first place first, with the day and the work energy
 * of their best. First place carries a trophy beside the word, which a screen reader hears.
 * The row of the rider who is looking is marked with `aria-current` and the word "You", so it
 * is not told by its colour alone.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon, RiderAvatar],
  selector: 'qs-leaderboard-list',
  styleUrl: './leaderboard-list.scss',
  templateUrl: './leaderboard-list.html',
})
export class LeaderboardList {
  readonly rows = input.required<readonly LeaderboardRow[]>();
}
