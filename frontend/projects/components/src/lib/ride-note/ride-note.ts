import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * A short notice over the ride, such as that the bike is back. It is a status, so a screen
 * reader hears it without focus moving, and the rider can dismiss it.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ride-note cockpit-panel', role: 'status', '[attr.data-tone]': 'tone()' },
  imports: [Icon],
  selector: 'qs-ride-note',
  styleUrl: './ride-note.scss',
  templateUrl: './ride-note.html',
})
export class RideNote {
  /** `warning` for something the rider should know went wrong; its icon says so too. */
  readonly tone = input<'success' | 'warning'>('success');
  readonly dismiss = output<void>();
}
