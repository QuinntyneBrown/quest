import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Btn } from '../btn/btn';
import { Icon } from '../icon/icon';

/**
 * The frame of a dialog: its heading, a sentence under it, a close button, the body and a
 * footer for its buttons (`[slot=footer]`). It draws the dimmed page behind the panel too. The
 * app opens it in a CDK Dialog, which traps focus, and names the dialog by `headingId` and
 * `descriptionId`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'dialog', '(click)': 'onBackdrop($event)' },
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
  /** While the dialog's work is under way it cannot be dismissed. */
  readonly busy = input(false);
  /** The rider pressed Close or the dimmed page behind the panel. */
  readonly dismiss = output<void>();

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === event.currentTarget && !this.busy()) this.dismiss.emit();
  }
}
