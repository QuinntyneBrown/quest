import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Tag } from '../tag/tag';

/**
 * One ride in the history: its route, when it was ridden, how long it lasted, its output and its
 * work energy. It is a link, to the ride's summary. A ride that ended early says so in words.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'history-row' },
  imports: [Tag],
  selector: 'a[qs-history-row]',
  styleUrl: './history-row.scss',
  templateUrl: './history-row.html',
})
export class HistoryRow {
  /** The route's name. */
  readonly route = input.required<string>();
  /** When it was ridden, as words. */
  readonly when = input.required<string>();
  /** How long it lasted, as a clock. */
  readonly duration = input.required<string>();
  readonly outputKj = input.required<number>();
  readonly workEnergyKj = input.required<number>();
  readonly endedEarly = input(false);
  /** Whether this ride is the rider's personal best on its route. */
  readonly best = input(false);

  protected readonly output = computed(() => this.outputKj().toFixed(1));
  protected readonly workEnergy = computed(() => this.workEnergyKj().toFixed(1));
}
