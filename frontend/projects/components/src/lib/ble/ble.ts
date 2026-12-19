import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icon } from '../icon/icon';

const WORDS = {
  connected: 'Bike connected',
  reconnecting: 'Reconnecting to the bike',
  connecting: 'Connecting to the bike',
  disconnected: 'Bike not connected',
} as const;

/**
 * The state of the link to the bike, on the ride screen: an icon and the state in words. It is
 * a status, so a change is announced. On a phone the words are hidden from sight only.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ble cockpit-panel', role: 'status', '[attr.data-ble]': 'state()' },
  imports: [Icon],
  selector: 'qs-ble',
  styleUrl: './ble.scss',
  templateUrl: './ble.html',
})
export class Ble {
  readonly state = input.required<keyof typeof WORDS>();
  protected readonly words = computed(() => WORDS[this.state()]);
}
