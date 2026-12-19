import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { RideNote } from '@quest/components/ride-note';
import { RecoveredRideNotice } from '../../ride/recovered-ride-notice';

/**
 * What the rider's pages share: the notice that a ride cut short has been kept, over whichever
 * of them the rider lands on. It loads with the first of those pages, not with the app.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RideNote, RouterOutlet],
  selector: 'qs-rider-shell',
  styleUrl: './rider-shell.scss',
  templateUrl: './rider-shell.html',
})
export class RiderShell {
  protected readonly recovered = inject(RecoveredRideNotice);
}
