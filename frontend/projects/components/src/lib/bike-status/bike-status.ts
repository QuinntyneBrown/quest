import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * The connected bike: its name, the state of the link in words, and the resistance it reports.
 * The name is data from the bike: it is bound as text and never read as markup. It is drawn
 * for a dark panel.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'bike-status' },
  imports: [Icon],
  selector: 'qs-bike-status',
  styleUrl: './bike-status.scss',
  templateUrl: './bike-status.html',
})
export class BikeStatus {
  readonly name = input.required<string>();
  /** The link state, in words: colour never carries it alone. */
  readonly state = input.required<string>();
  /** The resistance the bike reports, once it has reported one. */
  readonly resistance = input<number | null>(null);
}
