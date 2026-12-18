import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon } from '../icon/icon';
import { RiderAvatar } from '../rider-avatar/rider-avatar';

/**
 * Who is riding, in the header, and the way to switch rider. It sits on the `<a>` itself, so the
 * app adds the router's directives. The name is text: it is bound by interpolation and is the
 * link's label, "Riding as Quinn. Switch rider".
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'rider-switch', '[attr.aria-label]': "'Riding as ' + name() + '. Switch rider'" },
  imports: [Icon, RiderAvatar],
  selector: 'a[qs-rider-switch]',
  styleUrl: './rider-switch.scss',
  templateUrl: './rider-switch.html',
})
export class RiderSwitch {
  readonly name = input.required<string>();
}
