import { ChangeDetectionStrategy, Component, Injector, inject, signal } from '@angular/core';
import { BIKE_LINK, BLUETOOTH_SUPPORT } from '@quest/api';
import { BikeStatus } from '@quest/components/bike-status';
import { Btn } from '@quest/components/btn';
import { Icon } from '@quest/components/icon';
import { Panel } from '@quest/components/panel';
import { isSimulated } from '@quest/domain/bluetooth';
import { openDialog } from '../../dialogs/open-dialog';

/** Ride setup: what the ride needs before it starts. So far, the bike. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BikeStatus, Btn, Icon, Panel],
  selector: 'qs-ride-setup-page',
  styleUrl: './ride-setup.scss',
  templateUrl: './ride-setup.html',
})
export class RideSetupPage {
  private readonly injector = inject(Injector);
  protected readonly link = inject(BIKE_LINK);

  /** Whether a bike can be reached at all: Web Bluetooth, or the simulated bike. */
  protected readonly canConnect = inject(BLUETOOTH_SUPPORT).available() || isSimulated();
  /** The Connect dialog is being loaded. */
  protected readonly opening = signal(false);

  protected async connect(): Promise<void> {
    if (this.opening()) return;
    this.opening.set(true);
    try {
      await openDialog<void>(
        this.injector,
        () => import('../../dialogs/connect-bike/connect-bike').then((m) => m.ConnectBikeDialog),
        {
          labelledBy: 'connect-bike-title',
          describedBy: 'connect-bike-description',
          autoFocus: '#connect-bike-primary',
        },
      );
    } finally {
      this.opening.set(false);
    }
  }
}
