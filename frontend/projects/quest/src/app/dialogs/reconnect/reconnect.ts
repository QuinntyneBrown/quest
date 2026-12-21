import { Fullscreen } from '../../fullscreen/fullscreen';
import { DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  computed,
  inject,
  signal,
} from '@angular/core';
import { BIKE_LINK, CLOCK, RIDE_ENGINE } from '@quest/api';
import { Btn } from '@quest/components/btn';
import { CountdownRing } from '@quest/components/countdown-ring';
import { Icon } from '@quest/components/icon';
import { RideSheet } from '@quest/components/ride-sheet';
import { RECONNECT_WINDOW_MS } from '@quest/domain/bluetooth';
import { IntensityState, formatClock, sentTarget } from '@quest/domain/engine';
import { openDialog } from '../open-dialog';

/**
 * The sheet over a ride whose bike has dropped. While the link looks for the bike it counts
 * down the time left; when the bike is back it counts down to the ride resuming; when the link
 * has given up it offers Try again, through the browser's list, and End ride. The ride page
 * opens it while the ride waits for its bike and closes it when the ride goes on or ends.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ride-veil' },
  imports: [Fullscreen, Btn, CountdownRing, Icon, RideSheet],
  selector: 'qs-reconnect-dialog',
  styleUrl: './reconnect.scss',
  templateUrl: './reconnect.html',
})
export class ReconnectDialog {
  private readonly injector = inject(Injector);
  private readonly clock = inject(CLOCK);
  private readonly link = inject(BIKE_LINK);
  protected readonly engine = inject(RIDE_ENGINE);
  private readonly intensity = inject(IntensityState);

  /** The time, kept in step with the clock so the countdown moves. */
  private readonly now = signal(this.clock.now());

  /** What the sheet is saying: looking for the bike, connecting to a picked one, back, or lost. */
  protected readonly mode = computed(() => {
    if (this.engine.resumeIn() !== null) return 'back';
    switch (this.link.ble()) {
      case 'reconnecting':
        return 'looking';
      case 'connecting':
        return 'connecting';
      case 'disconnected':
        return 'lost';
      default:
        return 'back';
    }
  });

  protected readonly bike = computed(() => this.link.bikeName() ?? 'your bike');
  protected readonly pausedAt = computed(() => formatClock(this.engine.elapsed()));

  /** The seconds left before the link stops looking. */
  protected readonly left = computed(() => {
    const deadline = this.link.reconnectDeadline();
    return deadline === null ? 0 : Math.max(0, Math.ceil((deadline - this.now()) / 1000));
  });
  protected readonly leftClock = computed(() => formatClock(this.left()));
  protected readonly leftShare = computed(() => (this.left() * 1000) / RECONNECT_WINDOW_MS);

  /** The target resistance the bike is sent again when it is back. */
  protected readonly target = computed(() => {
    const entry = this.engine.entry();
    return entry ? sentTarget(entry, this.intensity.level(), this.link.range()) : null;
  });

  constructor() {
    // The rider cannot wave the sheet away: the ride is waiting on the bike.
    inject<DialogRef<void>>(DialogRef).disableClose = true;
    const stop = this.clock.every(1000, () => this.now.set(this.clock.now()));
    inject(DestroyRef).onDestroy(stop);
  }

  /** Connects again through the browser's list. A refusal leaves the sheet as it is. */
  protected tryAgain(): void {
    this.link.connect().catch(() => undefined);
  }

  /** Asks before ending the ride; Keep riding leaves the sheet looking for the bike. */
  protected async endRide(): Promise<void> {
    const question = await openDialog<boolean>(
      this.injector,
      () => import('../end-ride/end-ride').then((m) => m.EndRideDialog),
      {
        labelledBy: 'end-ride-title',
        describedBy: 'end-ride-description',
        autoFocus: '#end-ride-keep',
      },
    );
    question.closed.subscribe((confirmed) => {
      if (confirmed) this.engine.end();
    });
  }
}
