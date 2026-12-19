import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BIKE_LINK, BLUETOOTH_SUPPORT, RIDE_ENGINE } from '@quest/api';
import { BikeStatus } from '@quest/components/bike-status';
import { Btn } from '@quest/components/btn';
import { Icon } from '@quest/components/icon';
import { LinkAction } from '@quest/components/link-action';
import { Panel } from '@quest/components/panel';
import { RiderFigure } from '@quest/components/rider-figure';
import { RouteProfile } from '@quest/components/route-profile';
import { isSimulated } from '@quest/domain/bluetooth';
import { RouteTimeline, routeSummary } from '@quest/domain/engine';
import { openDialog } from '../../dialogs/open-dialog';
import { NextRide } from '../../ride/next-ride';

/** Ride setup: what the next ride will be, and what it needs before it starts. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BikeStatus, Btn, Icon, LinkAction, Panel, RiderFigure, RouteProfile, RouterLink],
  selector: 'qs-ride-setup-page',
  styleUrl: './ride-setup.scss',
  templateUrl: './ride-setup.html',
})
export class RideSetupPage {
  private readonly injector = inject(Injector);
  private readonly nextRide = inject(NextRide);
  private readonly engine = inject(RIDE_ENGINE);
  private readonly router = inject(Router);
  private readonly here = inject(ActivatedRoute);
  protected readonly link = inject(BIKE_LINK);

  /** Whether a bike can be reached at all: Web Bluetooth, or the simulated bike. */
  protected readonly canConnect = inject(BLUETOOTH_SUPPORT).available() || isSimulated();
  /** The Connect dialog is being loaded. */
  protected readonly opening = signal(false);

  /** The route of the next ride, as its panel shows it; `null` until it has been read. */
  protected readonly route = computed(() => {
    const route = this.nextRide.route();
    if (!route) return null;
    return { route, summary: routeSummary(route), bars: RouteTimeline.of(route).entries };
  });

  /** The scenery of the next ride; `null` until it is known, or if the list cannot be read. */
  protected readonly scenery = this.nextRide.scenery;

  /** The look the rider is drawn with; `null` until it is known. */
  protected readonly look = this.nextRide.look;

  /** Why the ride cannot start yet; `null` once it can. */
  protected readonly waitingFor = computed(() => {
    if (!this.canConnect) return 'Riding needs Chrome or Edge';
    return this.link.ble() === 'connected' ? null : 'Connect your bike to start';
  });

  /** Starts the ride on the route chosen, and goes to it. */
  protected async start(): Promise<void> {
    const route = this.nextRide.route();
    if (!route || this.waitingFor()) return;
    try {
      this.engine.start(route);
    } catch {
      // The bike dropped between the page being drawn and the press: the note says why.
      return;
    }
    await this.router.navigate(['riding'], { relativeTo: this.here });
  }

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
