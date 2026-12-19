import type { DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BIKE_LINK, RIDE_ENGINE } from '@quest/api';
import { Ble } from '@quest/components/ble';
import { Btn } from '@quest/components/btn';
import { BtnRound } from '@quest/components/btn-round';
import { Icon } from '@quest/components/icon';
import { Resistance } from '@quest/components/resistance';
import { RideClock } from '@quest/components/ride-clock';
import { RideLap } from '@quest/components/ride-lap';
import { RideNote } from '@quest/components/ride-note';
import { RideSheet } from '@quest/components/ride-sheet';
import { RouteStrip } from '@quest/components/route-strip';
import { SegmentCue } from '@quest/components/segment-cue';
import { SegmentPanel } from '@quest/components/segment-panel';
import { SegmentCueTimer, clampToRange, formatClock, rideReadout } from '@quest/domain/engine';
import { openDialog } from '../../dialogs/open-dialog';
import type { PauseResult } from '../../dialogs/pause/pause';
import { NextRide } from '../../ride/next-ride';

/** The range taken for a bike that has not reported one. */
const ASSUMED_RANGE = { min: 1, max: 32 };

/**
 * The ride screen: the cockpit over the scene. It binds the engine's and the link's signals to
 * presentation components and holds no rule of its own. A ride lives only in memory, so this
 * address opened without one, as after a reload, leads back to ride setup.
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.space)': 'onSpace($event)' },
  imports: [
    Ble,
    Btn,
    BtnRound,
    Icon,
    Resistance,
    RideClock,
    RideLap,
    RideNote,
    RideSheet,
    RouteStrip,
    RouterLink,
    SegmentCue,
    SegmentPanel,
  ],
  selector: 'qs-ride-page',
  styleUrl: './ride.scss',
  templateUrl: './ride.html',
})
export class RidePage {
  private readonly injector = inject(Injector);
  protected readonly engine = inject(RIDE_ENGINE);
  protected readonly link = inject(BIKE_LINK);
  protected readonly route = inject(NextRide).route;
  private readonly cueTimer = inject(SegmentCueTimer);

  /** What the screen reads off the ride at this second; `null` until a ride has started. */
  protected readonly view = computed(() => {
    const elapsed = this.engine.elapsed();
    const readout = rideReadout(this.engine.entries(), elapsed);
    if (!readout) return null;
    const { entry, next } = readout;
    return {
      ...readout,
      elapsed,
      clock: formatClock(elapsed),
      rideLeft: formatClock(readout.rideLeft),
      segmentLeft: formatClock(readout.segmentLeft),
      progress: `Ride progress: ${formatClock(elapsed)} of ${formatClock(readout.length)}`,
      // The target is what was sent to the bike: the route's value, within the bike's range.
      target: clampToRange(entry.targetResistance, this.link.range() ?? ASSUMED_RANGE),
      next: next && {
        kind: next.kind,
        targetResistance: clampToRange(next.targetResistance, this.link.range() ?? ASSUMED_RANGE),
        length: formatClock(next.seconds),
      },
    };
  });

  /**
   * The segment change cue: the segment that has just started and the target the bike was
   * sent, for 2 seconds; `null` between changes, when the screen is calm.
   */
  protected readonly cue = computed(() => {
    const entry = this.cueTimer.cue();
    if (!entry || this.engine.state() !== 'running') return null;
    const target = clampToRange(entry.targetResistance, this.link.range() ?? ASSUMED_RANGE);
    return { kind: entry.kind, target, words: SegmentCue.announcement(entry.kind, target) };
  });

  /** A notice over the ride, such as that the bike is back; `null` when there is none. */
  protected readonly notice = signal<string | null>(null);
  /** The sheet shown while the ride waits for its bike, or the promise of it while it loads. */
  private reconnect: Promise<DialogRef<void>> | null = null;

  constructor() {
    // While the ride waits for its bike the reconnect sheet is over it; when the ride goes on,
    // or ends, the sheet goes.
    effect(() => {
      const waiting = this.engine.state() === 'reconnecting';
      const resumed = this.engine.state() === 'running';
      untracked(() => (waiting ? this.showReconnect() : this.hideReconnect(resumed)));
    });
    if (this.engine.state() === 'ready')
      void inject(Router).navigate(['..'], {
        relativeTo: inject(ActivatedRoute),
        replaceUrl: true,
      });
  }

  /**
   * Pauses the ride and opens the pause sheet. The ride stops at once, before the sheet has
   * loaded. Leaving the sheet resumes the ride, unless the rider chose to end it.
   */
  protected async pause(): Promise<void> {
    if (this.engine.state() !== 'running') return;
    this.engine.pause();
    const sheet = await openDialog<PauseResult>(
      this.injector,
      () => import('../../dialogs/pause/pause').then((m) => m.PauseDialog),
      { labelledBy: 'pause-title', describedBy: 'pause-description', autoFocus: '#pause-resume' },
    );
    sheet.closed.subscribe((result) => {
      if (result === 'end') void this.confirmEnd();
      else this.engine.resume();
    });
  }

  /** Space pauses the ride, wherever focus is, unless it is on a control that Space works. */
  protected onSpace(event: Event): void {
    const target = event.target as Element | null;
    if (target?.closest('button, a, input, select, textarea, [role="slider"], [role="dialog"]'))
      return;
    event.preventDefault();
    void this.pause();
  }

  /** Asks before ending the ride early; Keep riding takes the rider back to the ride. */
  private async confirmEnd(): Promise<void> {
    const question = await openDialog<boolean>(
      this.injector,
      () => import('../../dialogs/end-ride/end-ride').then((m) => m.EndRideDialog),
      {
        labelledBy: 'end-ride-title',
        describedBy: 'end-ride-description',
        autoFocus: '#end-ride-keep',
      },
    );
    question.closed.subscribe((confirmed) => {
      if (confirmed) this.engine.end();
      else this.engine.resume();
    });
  }

  private showReconnect(): void {
    this.notice.set(null);
    this.reconnect ??= openDialog<void>(
      this.injector,
      () => import('../../dialogs/reconnect/reconnect').then((m) => m.ReconnectDialog),
      {
        labelledBy: 'reconnect-title',
        describedBy: 'reconnect-description',
        autoFocus: '#reconnect-action',
      },
    );
  }

  private hideReconnect(resumed: boolean): void {
    const sheet = this.reconnect;
    if (!sheet) return;
    this.reconnect = null;
    void sheet.then((ref) => ref.close());
    const target = this.view()?.target;
    if (resumed && target !== undefined)
      this.notice.set(`Bike reconnected. Target resistance ${target} sent again.`);
  }
}
