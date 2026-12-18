import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** A button, or a link that looks like one. It sits on the `<button>` or `<a>` itself. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'btn', '[class.btn--primary]': "variant() === 'primary'" },
  selector: 'button[qs-btn], a[qs-btn]',
  styleUrl: './btn.scss',
  templateUrl: './btn.html',
})
export class Btn {
  readonly variant = input<'default' | 'primary'>('default');
}
