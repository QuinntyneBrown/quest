import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A button, or a link that looks like one. It sits on the `<button>` or `<a>` itself. While its
 * work is under way set `aria-busy="true"`: it shows a spinner and takes no more presses.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'btn',
    '[class.btn--primary]': "variant() === 'primary'",
    '[class.btn--ghost]': "variant() === 'ghost'",
    '[class.btn--danger]': "variant() === 'danger'",
    '[class.btn--on-dark]': "variant() === 'on-dark'",
    '[class.btn--icon]': 'iconOnly()',
    '[class.btn--lg]': "size() === 'lg'",
    '[class.btn--xl]': "size() === 'xl'",
    '[class.btn--block]': 'block()',
  },
  selector: 'button[qs-btn], a[qs-btn]',
  styleUrl: './btn.scss',
  templateUrl: './btn.html',
})
export class Btn {
  /** `on-dark` is the plain button of the cockpit; `danger` ends or removes something. */
  readonly variant = input<'default' | 'primary' | 'ghost' | 'danger' | 'on-dark'>('default');
  readonly size = input<'md' | 'lg' | 'xl'>('md');
  /** As wide as what holds it. */
  readonly block = input(false);
  /** A square button that holds an icon alone; give it an `aria-label`. */
  readonly iconOnly = input(false);
}
