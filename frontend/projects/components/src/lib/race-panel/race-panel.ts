import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { RaceStanding } from '@quest/api';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icon-paths';

const WORDS: Record<RaceStanding, string> = {
  ahead: 'Ahead of your best',
  behind: 'Behind your best',
  level: 'Level with your best',
  none: 'Work energy',
};
const ICONS: Record<RaceStanding, IconName> = {
  ahead: 'trending-up',
  behind: 'trending-down',
  level: 'minus',
  none: 'flame',
};

/**
 * The race with the rider's personal best: whether they are ahead or behind, in words, with an
 * icon for each and the gap in kJ; colour is a third carrier, never the only one. Two lanes
 * show how far through the best's work energy the rider and the best are. With no best it
 * shows the work energy so far and how to set a first best.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'race cockpit-panel',
    role: 'region',
    'aria-label': 'Personal best',
    '[attr.data-race]': 'state()',
  },
  imports: [Icon],
  selector: 'qs-race-panel',
  styleUrl: './race-panel.scss',
  templateUrl: './race-panel.html',
})
export class RacePanel {
  readonly state = input.required<RaceStanding>();
  /** The ride's work energy less the best's at the same point, in kJ. */
  readonly gapKj = input(0);
  /** The ride's work energy so far, in kJ. */
  readonly workKj = input(0);
  /** The best's work energy at the same point, in kJ. */
  readonly bestKj = input(0);
  /** The best's work energy at its end, in kJ: the length of the lanes. */
  readonly bestTotalKj = input(0);
  /** Whether the gap is held still, outside a work segment. */
  readonly held = input(false);
  /** The route's name, for the way to a first best. */
  readonly route = input('');

  protected readonly words = computed(() => WORDS[this.state()]);
  protected readonly icon = computed(() => ICONS[this.state()]);
  /** "+4.2", "−3.1" or "0.0" against a best; the work energy so far without one. */
  protected readonly delta = computed(() => {
    if (this.state() === 'none') return this.workKj().toFixed(1);
    const gap = Math.round(this.gapKj() * 10) / 10;
    const size = Math.abs(gap).toFixed(1);
    return gap > 0 ? '+' + size : gap < 0 ? '−' + size : size;
  });
  protected readonly you = computed(() => this.share(this.workKj()));
  protected readonly best = computed(() => this.share(this.bestKj()));

  /** How far along a lane this much work energy is, as a percentage of the best's whole. */
  private share(kj: number): string {
    const total = this.bestTotalKj();
    return (total > 0 ? Math.min(100, Math.max(0, (kj / total) * 100)) : 0).toFixed(1) + '%';
  }
}
