import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The outline of a history row while the rides are read. It says nothing to a screen reader. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'history-row', 'aria-hidden': 'true' },
  selector: 'qs-history-row-skeleton',
  styleUrl: './history-row-skeleton.scss',
  templateUrl: './history-row-skeleton.html',
})
export class HistoryRowSkeleton {}
