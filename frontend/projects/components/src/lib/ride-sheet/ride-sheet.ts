import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A sheet of the cockpit: a heading, a sentence, and under them the facts (`[slot=facts]`) and
 * the buttons (`[slot=actions]`). It is used over a paused ride and where a ride has ended. A
 * dialog names itself by `headingId` and `textId`.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ride-sheet cockpit-panel' },
  selector: 'qs-ride-sheet',
  styleUrl: './ride-sheet.scss',
  templateUrl: './ride-sheet.html',
})
export class RideSheet {
  readonly heading = input.required<string>();
  readonly headingId = input.required<string>();
  readonly text = input('');
  readonly textId = input<string | null>(null);
}
