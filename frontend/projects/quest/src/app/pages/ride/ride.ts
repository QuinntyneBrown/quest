import { keepScreenAwake } from './keep-screen-awake';
import { PLAYLIST_STORE, RIDER_STORE } from '@quest/api';
import { IndexedDbPlaylistStore } from '@quest/domain/playlist';
import type { DialogRef } from '@angular/cdk/dialog';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { RaceTracker, RideRecorder } from '@quest/domain/rides';
import { MiniMap } from '@quest/world/map';
import { drawBackend } from '@quest/world/support';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  Injector,
  ViewContainerRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BIKE_LINK, CLOCK, RIDE_ENGINE } from '@quest/api';
import { Ble } from '@quest/components/ble';
import { Btn } from '@quest/components/btn';
import { BtnRound } from '@quest/components/btn-round';
import { Icon } from '@quest/components/icon';
import { Intensity } from '@quest/components/intensity';
import { LiveStats } from '@quest/components/live-stats';
import { RacePanel } from '@quest/components/race-panel';
import { Resistance } from '@quest/components/resistance';
import { RideClock } from '@quest/components/ride-clock';
import { RideLap } from '@quest/components/ride-lap';
import { RideNote } from '@quest/components/ride-note';
import { RideSheet } from '@quest/components/ride-sheet';
import { RouteStrip } from '@quest/components/route-strip';
import { SegmentCue } from '@quest/components/segment-cue';
import { SegmentPanel } from '@quest/components/segment-panel';
import {
  IntensityScale,
  IntensityState,
  PowerMeter,
  RiderMotion,
  crankTurns,
  SegmentCueTimer,
  formatClock,
  rideReadout,
  sentTarget,
} from '@quest/domain/engine';
import { openDialog } from '../../dialogs/open-dialog';
import type { FullMapData } from '../../dialogs/full-map/full-map';
import type { PauseResult } from '../../dialogs/pause/pause';
import { NextRide } from '../../ride/next-ride';

/** How long the control says what a change of intensity will do. */
const TIP_MS = 3000;

/**
 * The ride screen: the cockpit over the scene. It binds the engine's and the link's signals to
 * presentation components and holds no rule of its own. A ride lives only in memory, so this
 * address opened without one, as after a reload, leads back to ride setup.
 */
/** How long the end of a ride stands on the screen before its summary opens. */
const SUMMARY_AFTER_MS = 2000;

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:fullscreenchange)': 'syncFullscreen()',
    '(document:keydown.space)': 'onSpace($event)',
  },
  imports: [
    Ble,
    Btn,
    MiniMap,
    RacePanel,
    BtnRound,
    Icon,
    Intensity,
    LiveStats,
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
  providers: [{ provide: PLAYLIST_STORE, useClass: IndexedDbPlaylistStore }],
  selector: 'qs-ride-page',
  styleUrl: './ride.scss',
  templateUrl: './ride.html',
})
export class RidePage {
  private readonly injector = inject(Injector);
  protected readonly engine = inject(RIDE_ENGINE);
  protected readonly link = inject(BIKE_LINK);
  protected readonly route = inject(NextRide).route;
  /** The scenery ridden through: the scene's backdrop until the 3D scene is built. */
  protected readonly scenery = inject(NextRide).scenery;
  private readonly cueTimer = inject(SegmentCueTimer);
  private readonly clock = inject(CLOCK);
  protected readonly intensity = inject(IntensityState);
  protected readonly power = inject(PowerMeter);
  /** How far the rider has moved through the scenery. */
  protected readonly motion = inject(RiderMotion);
  /** The distance at this instant, for the 3D scene to ask as it draws each frame. */
  protected readonly distanceNow = () => this.motion.now();
  private readonly inset = viewChild(MiniMap);
  /** Where the 3D scene is put, behind the cockpit. */
  private readonly sceneHost = viewChild.required('sceneHost', { read: ViewContainerRef });
  /** How far the cranks have turned at this instant, in radians, for the scene's rider. */
  protected readonly crankNow = () => crankTurns(this.motion.now()) * 2 * Math.PI;
  /** The turns of the cranks so far, to a hundredth, as the scene carries them. */
  protected readonly turns = computed(
    () => Math.round(crankTurns(this.motion.metres()) * 100) / 100,
  );
  /** The look the rider is drawn with. */
  private readonly look = inject(NextRide).look;
  /** That distance in whole metres, as the scene carries it. */
  protected readonly metres = computed(() => Math.round(this.motion.metres()));
  /** The race with the rider's personal best; `null` until the best has been looked for. */
  protected readonly race = inject(RaceTracker).state;
  /** What a screen reader is told when the rider goes ahead of the best or falls behind. */
  protected readonly raceWords = toSignal(
    inject(RaceTracker).changed.pipe(
      map((side): string => (side === 'ahead' ? 'Ahead of your best' : 'Behind your best')),
    ),
    { initialValue: '' },
  );

  /** What a change of intensity just made will do, for a moment; `null` otherwise. */
  protected readonly tip = signal<string | null>(null);
  private clearTip: (() => void) | null = null;

  /** What the screen reads off the ride at this second; `null` until a ride has started. */
  protected readonly view = computed(() => {
    const elapsed = this.engine.elapsed();
    const readout = rideReadout(this.engine.entries(), elapsed);
    if (!readout) return null;
    const { entry, next } = readout;
    const level = this.intensity.level();
    const range = this.link.range();
    return {
      ...readout,
      elapsed,
      clock: formatClock(elapsed),
      rideLeft: formatClock(readout.rideLeft),
      segmentLeft: formatClock(readout.segmentLeft),
      progress: `Ride progress: ${formatClock(elapsed)} of ${formatClock(readout.length)}`,
      // The target is what was sent to the bike: the route's value, scaled by the intensity
      // if it is a work segment, within the bike's range.
      target: sentTarget(entry, level, range),
      change: this.changeFor(entry, level),
      next: next && {
        kind: next.kind,
        targetResistance: sentTarget(next, level, range),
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
    const target = sentTarget(entry, this.intensity.level(), this.link.range());
    return { kind: entry.kind, target, words: SegmentCue.announcement(entry.kind, target) };
  });

  /** The device could not start the 3D scene: the ride goes on over the scenery's picture. */
  private sceneFailed(): void {
    this.sceneHost().clear();
    this.inset()?.followClock();
    this.notice.set('This device couldn’t open the 3D view. The ride goes on without it.');
  }

  /** The ride's record once it has ended and been saved; the summary opens on it. */
  protected readonly saved = inject(RideRecorder).record;

  /** A notice over the ride, such as that the bike is back; `null` when there is none. */
  protected readonly notice = signal<string | null>(null);
  /** The sheet shown while the ride waits for its bike, or the promise of it while it loads. */
  private reconnect: Promise<DialogRef<void>> | null = null;

  private readonly doc = inject(DOCUMENT);
  protected readonly canFullscreen = this.doc.fullscreenEnabled;
  protected readonly fullscreen = signal(this.doc.fullscreenElement === this.doc.documentElement);
  private entered = false;

  protected syncFullscreen(): void {
    this.fullscreen.set(this.doc.fullscreenElement === this.doc.documentElement);
    if (!this.fullscreen()) this.entered = false;
  }

  protected async toggleFullscreen(): Promise<void> {
    try {
      if (this.fullscreen()) await this.doc.exitFullscreen();
      else {
        await this.doc.documentElement.requestFullscreen();
        this.entered = true;
      }
    } catch {
      // The browser may refuse a request. The current display is still usable.
    }
    this.syncFullscreen();
  }

  private readonly playerHost = viewChild('playerHost', { read: ViewContainerRef });
  constructor() {
    const store = inject(PLAYLIST_STORE);
    const rider = inject(RIDER_STORE).current();
    const life = inject(DestroyRef);
    keepScreenAwake(this.doc, life);
    life.onDestroy(() => {
      if (this.entered && this.doc.fullscreenElement === this.doc.documentElement)
        void this.doc.exitFullscreen().catch(() => undefined);
    });
    afterNextRender(async () => {
      if (!rider) return;
      try {
        const videos = await store.list(rider.id);
        if (life.destroyed || !videos.length) return;
        if (!navigator.onLine) {
          this.notice.set('Videos need a network. Your ride goes on.');
          return;
        }
        const { PipPlayer } = await import('@quest/video');
        if (!life.destroyed)
          this.playerHost()?.createComponent(PipPlayer).setInput('videos', videos);
      } catch {
        if (!life.destroyed) this.notice.set('Videos could not load. Your ride goes on.');
      }
    });
    // The 3D library and the scene are fetched here, when this screen opens and only if the
    // browser can draw them: a dynamic import, which costs the first load nothing (ADR 0005).
    {
      const destroyRef = inject(DestroyRef);
      let left = false;
      destroyRef.onDestroy(() => (left = true));
      afterNextRender(async () => {
        const backend = await drawBackend();
        // A device that cannot draw the scene rides over the scenery's picture, and is not
        // told so: nothing has gone wrong.
        if (!backend || left) return;
        try {
          const { RideScene } = await import('@quest/world');
          if (left) return;
          const scene = this.sceneHost().createComponent(RideScene);
          scene.setInput('use', backend);
          scene.setInput('distance', this.distanceNow);
          // The scenery of this ride, as it stood when the screen opened.
          scene.setInput('scenery', this.scenery());
          scene.setInput('look', this.look());
          scene.setInput('crank', this.crankNow);
          scene.instance.frameDistance.subscribe((distance) => this.inset()?.followFrame(distance));
          scene.instance.failed.subscribe(() => this.sceneFailed());
        } catch {
          if (!left) this.sceneFailed();
        }
      });
    }
    // Once the ride is over and saved, the sheet stands for about 2 seconds while the bike
    // drops to its lowest resistance, then the summary opens. A ride that could not be saved
    // has no summary: the sheet stays, with the way back to the routes.
    const router = inject(Router);
    let opening: (() => void) | null = null;
    effect(() => {
      const record = this.saved();
      if (!record || opening) return;
      opening = this.clock.every(SUMMARY_AFTER_MS, () => {
        opening?.();
        void router.navigate(['/rides', record.id], { state: { justRidden: true } });
      });
    });
    inject(DestroyRef).onDestroy(() => opening?.());
    // While the ride waits for its bike the reconnect sheet is over it; when the ride goes on,
    // or ends, the sheet goes.
    effect(() => {
      const waiting = this.engine.state() === 'reconnecting';
      const resumed = this.engine.state() === 'running';
      untracked(() => (waiting ? this.showReconnect() : this.hideReconnect(resumed)));
    });
    inject(DestroyRef).onDestroy(() => this.hideTip());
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
    await this.showPause();
  }

  private async showPause(): Promise<void> {
    const sheet = await openDialog<PauseResult>(
      this.injector,
      () => import('../../dialogs/pause/pause').then((m) => m.PauseDialog),
      { labelledBy: 'pause-title', describedBy: 'pause-description', autoFocus: '#pause-resume' },
    );
    sheet.closed.subscribe((result) => {
      if (result) void this.confirmEnd(result === 'disconnect');
      else this.engine.resume();
    });
  }

  /** Opens the full map over the ride, which goes on behind it. */
  protected async openMap(): Promise<void> {
    const scenery = this.scenery();
    if (!scenery?.assets) return;
    await openDialog<void, FullMapData>(
      this.injector,
      () => import('../../dialogs/full-map/full-map').then((m) => m.FullMapDialog),
      {
        labelledBy: 'full-map-title',
        describedBy: 'full-map-description',
        autoFocus: '#full-map-close',
        data: { place: scenery.name, assets: scenery.assets, distance: this.distanceNow },
      },
    );
  }

  /** Space pauses the ride, wherever focus is, unless it is on a control that Space works. */
  protected onSpace(event: Event): void {
    const target = event.target as Element | null;
    if (target?.closest('button, a, input, select, textarea, [role="slider"], [role="dialog"]'))
      return;
    event.preventDefault();
    void this.pause();
  }

  /** Never leave a running engine behind setup when the browser goes Back. */
  canLeave(): boolean {
    switch (this.engine.state()) {
      case 'running':
        this.engine.pause();
        void this.confirmEnd();
        return false;
      case 'paused':
      case 'reconnecting':
        return false;
      default:
        return true;
    }
  }
  /** Asks before ending the ride early; Keep riding takes the rider back to the ride. */
  private async confirmEnd(disconnect = false): Promise<void> {
    const question = await openDialog<boolean>(
      this.injector,
      () => import('../../dialogs/end-ride/end-ride').then((m) => m.EndRideDialog),
      {
        // A cancelled Back restores the history position with a second popstate.
        closeOnNavigation: false,
        data: disconnect,
        labelledBy: 'end-ride-title',
        describedBy: 'end-ride-description',
        autoFocus: '#end-ride-keep',
      },
    );
    question.closed.subscribe((confirmed) => {
      if (confirmed) {
        this.engine.end();
        if (disconnect) void this.link.disconnect().catch(() => undefined);
      } else if (disconnect) void this.showPause();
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

  /** Sets the intensity the rider asked for, and says for a moment what it will do. */
  protected setIntensity(level: number): void {
    const before = this.intensity.level();
    this.intensity.set(level);
    if (this.intensity.level() === before) return;
    const change = IntensityScale.change(this.intensity.level());
    const working = this.engine.entry()?.kind === 'work';
    this.tip.set(
      working
        ? change
          ? `Work ${change} from now on`
          : 'Work as the route has it from now on'
        : 'Applies to your next Work segment',
    );
    this.clearTip?.();
    this.clearTip = this.clock.every(TIP_MS, () => this.hideTip());
  }

  private hideTip(): void {
    this.clearTip?.();
    this.clearTip = null;
    this.tip.set(null);
  }

  /** What the intensity is doing to a work segment's target; `null` when it does nothing. */
  private changeFor(
    entry: { kind: string; targetResistance: number },
    level: number,
  ): string | null {
    if (entry.kind !== 'work') return null;
    const asked = IntensityScale.target(
      { kind: 'work', targetResistance: entry.targetResistance },
      level,
    );
    const range = this.link.range();
    if (range && asked > range.max) return 'Bike maximum';
    if (range && asked < range.min) return 'Bike minimum';
    const change = IntensityScale.change(level);
    return change && `Work ${change}`;
  }
}
