import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/**
 * The target resistance, large, and beside it the resistance the bike reports. The bike's own
 * number is always shown as reported, never the target in its place; while the two differ the
 * bike's number is marked as settling.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'resistance cockpit-panel', role: 'region', 'aria-label': 'Resistance' },
  selector: 'qs-resistance',
  styleUrl: './resistance.scss',
  templateUrl: './resistance.html',
})
export class Resistance {
  readonly target = input.required<number>();
  /** What the intensity is doing to the target, such as "Work +20%"; `null` for nothing. */
  readonly change = input<string | null>(null);
  /** The resistance the bike reports; `null` until it has reported one. */
  readonly bike = input<number | null>(null);

  protected readonly settling = computed(
    () => this.bike() !== null && this.bike() !== this.target(),
  );
}
