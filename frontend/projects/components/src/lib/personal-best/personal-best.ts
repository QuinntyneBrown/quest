import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** A rider's personal best on a route, in short: "PB 182.0 kJ" of work energy. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pb' },
  selector: 'qs-personal-best',
  styleUrl: './personal-best.scss',
  templateUrl: './personal-best.html',
})
export class PersonalBest {
  /** The best's work energy, in kJ. */
  readonly kj = input.required<number>();
  protected readonly value = computed(() => this.kj().toFixed(1));
}
