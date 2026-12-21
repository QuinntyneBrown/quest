import { Fullscreen } from '../../fullscreen/fullscreen';
import { DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { BIKE_LINK, BikeLinkError, CLOCK } from '@quest/api';
import { Alert } from '@quest/components/alert';
import { Btn } from '@quest/components/btn';
import { Dialog } from '@quest/components/dialog';
import { InlineStatus } from '@quest/components/inline-status';

/** How long the dialog shows that the bike is connected before it closes on its own. */
const SUCCESS_SHOWN_MS = 1500;

/**
 * Connects the bike: the rider chooses Connect and picks the bike in the browser's own list.
 * It shows the picker being waited on, the bike being connected, that it is connected, that
 * the list was closed without a choice, or that the bike could not be reached.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Fullscreen, Alert, Btn, Dialog, InlineStatus],
  selector: 'qs-connect-bike-dialog',
  styleUrl: './connect-bike.scss',
  templateUrl: './connect-bike.html',
})
export class ConnectBikeDialog {
  private readonly ref = inject<DialogRef<void>>(DialogRef);
  private readonly clock = inject(CLOCK);
  protected readonly link = inject(BIKE_LINK);

  protected readonly state = signal<'default' | 'busy' | 'success' | 'cancelled' | 'failed'>(
    'default',
  );
  private stopClosing: (() => void) | null = null;

  protected readonly heading = computed(() =>
    this.state() === 'success' ? 'Connected to ' + this.link.bikeName() : 'Connect your bike',
  );

  protected readonly description = computed(() => {
    const range = this.link.range();
    return this.state() === 'success' && range
      ? `Resistance ${range.min} to ${range.max}. Quest sets it as you ride.`
      : 'Turn the bike on and pedal a few strokes to wake it. Then choose Connect and pick your bike in the list your browser shows.';
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopClosing?.());
  }

  /** Connect, Try again and Done are one button, so focus stays on it as the dialog changes. */
  protected async primary(): Promise<void> {
    if (this.state() === 'success') return this.ref.close();
    if (this.state() === 'busy') return;
    this.setBusy(true);
    try {
      await this.link.connect();
      this.setBusy(false);
      this.state.set('success');
      this.stopClosing = this.clock.every(SUCCESS_SHOWN_MS, () => this.ref.close());
    } catch (error) {
      this.setBusy(false);
      const cancelled = error instanceof BikeLinkError && error.code === 'cancelled';
      this.state.set(cancelled ? 'cancelled' : 'failed');
    }
  }

  protected close(): void {
    this.ref.close();
  }

  /** While the bike is being connected the dialog stays open. */
  private setBusy(busy: boolean): void {
    if (busy) this.state.set('busy');
    this.ref.disableClose = busy;
  }
}
