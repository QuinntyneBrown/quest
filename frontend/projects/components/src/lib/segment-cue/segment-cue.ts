import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type Kind = 'warm-up' | 'work' | 'recovery' | 'cool-down';

/** What the cue calls each kind: an instruction to the rider, so recovery is "Recover". */
const WORDS: Record<Kind, string> = {
  'warm-up': 'Warm-up',
  work: 'Work',
  recovery: 'Recover',
  'cool-down': 'Cool-down',
};

/**
 * The segment change cue: a large label for the segment that has just started, with its target
 * resistance, pulsing three beats so the rider cannot miss it. Under reduced motion it fades in
 * instead. It is decoration to assistive technology: whoever shows it announces the change once.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'cue', '[attr.data-kind]': 'kind()' },
  selector: 'qs-segment-cue',
  styleUrl: './segment-cue.scss',
  templateUrl: './segment-cue.html',
})
export class SegmentCue {
  readonly kind = input.required<Kind>();
  readonly target = input.required<number>();

  protected readonly word = computed(() => WORDS[this.kind()]);
  /** The cue in words, for whoever announces it. */
  static announcement(kind: Kind, target: number): string {
    return `${WORDS[kind]}. Target resistance ${target}.`;
  }
}
