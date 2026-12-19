import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Icon } from '../icon/icon';

/**
 * The four kinds of segment, each a word beside its icon on the kind's colour. Work is hatched
 * as well, as it is in a profile, so no kind is told apart by colour alone.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'segment-legend', role: 'list', 'aria-label': 'Segment kinds' },
  imports: [Icon],
  selector: 'qs-segment-legend',
  styleUrl: './segment-legend.scss',
  templateUrl: './segment-legend.html',
})
export class SegmentLegend {
  protected readonly kinds = [
    { kind: 'warm-up', word: 'Warm-up' },
    { kind: 'work', word: 'Work' },
    { kind: 'recovery', word: 'Recovery' },
    { kind: 'cool-down', word: 'Cool-down' },
  ] as const;
}
