import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * A choice among a few, such as one route of a filter. It is a button; the page sets
 * `aria-pressed` on the one chosen, and that is what marks it, beside the colour: a chosen chip
 * also carries a heavier border.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'chip' },
  selector: 'button[qs-chip]',
  styleUrl: './chip.scss',
  templateUrl: './chip.html',
})
export class Chip {}
