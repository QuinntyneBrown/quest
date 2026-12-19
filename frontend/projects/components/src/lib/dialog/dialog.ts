import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Btn } from '../btn/btn';
import { Icon } from '../icon/icon';
import type { IconName } from '../icon/icon-paths';

/**
 * The frame of a dialog: its heading, a sentence under it, a close button, the body and a
 * footer for its buttons (`[slot=footer]`). It draws the dimmed page behind the panel too. The
 * app opens it in a CDK Dialog, which traps focus, and names the dialog by `headingId` and
 * `descriptionId`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'dialog',
    '[class.dialog--cockpit]': "tone() === 'cockpit'",
    '(click)': 'onBackdrop($event)',
  },
  imports: [Btn, Icon],
  selector: 'qs-dialog',
  styleUrl: './dialog.scss',
  templateUrl: './dialog.html',
})
export class Dialog {
  readonly heading = input.required<string>();
  readonly headingId = input.required<string>();
  readonly description = input('');
  readonly descriptionId = input.required<string>();
  /** An icon beside the heading, and its tone. */
  readonly icon = input<IconName | null>(null);
  readonly iconTone = input<'info' | 'success' | 'danger'>('info');
  /** `cockpit` for a dialog over the ride screen, which is dark in both themes. */
  readonly tone = input<'default' | 'cockpit'>('default');
  /** Whether the dialog has a Close button; one that ends on a single button has none. */
  readonly closable = input(true);
  /** While the dialog's work is under way it cannot be dismissed. */
  readonly busy = input(false);
  /** The rider pressed Close or the dimmed page behind the panel. */
  readonly dismiss = output<void>();

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.busy() && this.closable())
      this.dismiss.emit();
  }
}
