import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Work under way, said in words beside a spinner, with a bar under it when `progress` is set.
 * It is a status: a screen reader hears the words; the spinner and the bar are decoration.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-status', role: 'status' },
  selector: 'qs-inline-status',
  styleUrl: './inline-status.scss',
  templateUrl: './inline-status.html',
})
export class InlineStatus {
  /** Shows a bar that runs without an end, for work whose length is not known. */
  readonly progress = input(false);
}
