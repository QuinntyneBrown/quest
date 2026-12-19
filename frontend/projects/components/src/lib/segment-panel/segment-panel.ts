import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Icon } from '../icon/icon';

type Kind = 'warm-up' | 'work' | 'recovery' | 'cool-down';

const WORDS: Record<Kind, string> = {
  'warm-up': 'Warm-up',
  work: 'Work',
  recovery: 'Recovery',
  'cool-down': 'Cool-down',
};

/** The segment after this one: its kind, its target resistance and its length as a clock. */
export interface NextSegment {
  readonly kind: Kind;
  readonly targetResistance: number;
  readonly length: string;
}

/**
 * The segment being ridden: its kind as an icon and a word, the time left in it as a large
 * countdown over a draining bar, and what comes next. In the last 3 seconds it carries
 * `data-countdown`. A kind is always an icon and a word, never colour alone.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'segment-panel cockpit-panel',
    role: 'region',
    'aria-label': 'Current segment',
    '[attr.data-kind]': 'kind()',
    '[attr.data-countdown]': "countdown() ? '' : null",
  },
  imports: [Icon],
  selector: 'qs-segment-panel',
  styleUrl: './segment-panel.scss',
  templateUrl: './segment-panel.html',
})
export class SegmentPanel {
  readonly kind = input.required<Kind>();
  /** The time left in the segment, as a clock: "1:12". */
  readonly left = input.required<string>();
  /** The share of the segment still to ride, from 1 down to 0. */
  readonly share = input.required<number>();
  /** Whether the segment is in its last 3 seconds. */
  readonly countdown = input(false);
  /** What comes next; `null` when the ride ends after this segment. */
  readonly next = input<NextSegment | null>(null);

  protected readonly word = computed(() => WORDS[this.kind()]);
  protected readonly nextWord = computed(() => {
    const next = this.next();
    return next ? WORDS[next.kind] : null;
  });
  protected readonly drain = computed(
    () => (Math.min(1, Math.max(0, this.share())) * 100).toFixed(2) + '%',
  );
}
