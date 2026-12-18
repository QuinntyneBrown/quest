import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The outline of a rider card while the riders are read. It says nothing to a screen reader. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'rider-card', 'aria-hidden': 'true' },
  selector: 'qs-rider-card-skeleton',
  styleUrl: './rider-card-skeleton.scss',
  templateUrl: './rider-card-skeleton.html',
})
export class RiderCardSkeleton {}
