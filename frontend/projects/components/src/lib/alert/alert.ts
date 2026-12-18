import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * A notice in the page: a heading and a sentence as its content. `info` is a status a screen
 * reader hears in turn; `danger` is an alert it hears at once. The icon and the words carry the
 * tone; the colour only supports them.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'alert',
    '[class.alert--info]': "tone() === 'info'",
    '[class.alert--danger]': "tone() === 'danger'",
    '[attr.role]': "tone() === 'danger' ? 'alert' : 'status'",
  },
  imports: [Icon],
  selector: 'qs-alert',
  styleUrl: './alert.scss',
  templateUrl: './alert.html',
})
export class Alert {
  readonly tone = input<'info' | 'danger'>('info');
  readonly heading = input.required<string>();
}
