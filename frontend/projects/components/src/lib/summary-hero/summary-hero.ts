import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { Tag } from '../tag/tag';

/** One piece of confetti: where it starts, its colour, its turn, its delay and where it lands. */
interface Piece {
  readonly x: string;
  readonly colour: string;
  readonly turn: string;
  readonly delay: string;
  readonly fall: string;
  readonly drift: string;
}

const COLOURS = [
  'var(--palette-ink-900)',
  'var(--palette-white)',
  'var(--color-segment-work)',
  'var(--color-segment-recovery)',
  'var(--color-segment-warm-up)',
];
/** The same 24 pieces every time: a celebration needs no chance, and a test can count on it. */
const PIECES: readonly Piece[] = Array.from({ length: 24 }, (_, index) => ({
  x: `${(index * 37) % 100}%`,
  colour: COLOURS[index % COLOURS.length],
  turn: `${(index * 47) % 360}deg`,
  delay: `${index * 60}ms`,
  fall: `${10 + ((index * 13) % 17)}rem`,
  drift: `${-3 + (index % 5) * 1.5}rem`,
}));

/**
 * The head of a ride's summary: how the ride ended, the headline, a sentence on how it stands
 * against the best, and its work energy. A new best is lime and plays the confetti once; the
 * confetti is decoration, hidden from assistive technology and removed for a rider who asked
 * for less motion. A ride that ended early says so in words.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'summary-hero',
    role: 'region',
    'aria-labelledby': 'summary-heading',
    '[class.summary-hero--best]': 'best()',
  },
  imports: [Icon, Tag],
  selector: 'qs-summary-hero',
  styleUrl: './summary-hero.scss',
  templateUrl: './summary-hero.html',
})
export class SummaryHero {
  readonly kicker = input.required<string>();
  readonly heading = input.required<string>();
  readonly line = input.required<string>();
  /** The ride's work energy, in kJ. */
  readonly workKj = input.required<number>();
  /** The lime hero of a personal best. */
  readonly best = input(false);
  /** Whether to play the confetti: for a best just set, not one looked back on. */
  readonly celebrate = input(false);
  readonly endedEarly = input(false);
  /** A picture of the scenery ridden through, behind the words; a best has the lime alone. */
  readonly photo = input('');
  /** The rider's new place on the leaderboard, in words, when the ride moved them up. */
  readonly place = input('');

  protected readonly work = computed(() => this.workKj().toFixed(1));
  protected readonly pieces = PIECES;
}
