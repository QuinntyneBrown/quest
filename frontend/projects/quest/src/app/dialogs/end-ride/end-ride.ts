import { DialogRef } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Btn } from '@quest/components/btn';
import { Dialog } from '@quest/components/dialog';

/** Asks before a ride is ended early. It closes with `true` only when the rider confirms. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Btn, Dialog],
  selector: 'qs-end-ride-dialog',
  styleUrl: './end-ride.scss',
  templateUrl: './end-ride.html',
})
export class EndRideDialog {
  private readonly ref = inject<DialogRef<boolean>>(DialogRef);

  protected keepRiding(): void {
    this.ref.close(false);
  }

  protected endRide(): void {
    this.ref.close(true);
  }
}
