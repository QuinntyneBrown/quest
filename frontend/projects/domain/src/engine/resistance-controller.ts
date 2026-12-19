import type { Signal } from '@angular/core';
import type { RideEngineContract, ResistanceRange, TimelineEntry } from '@quest/api';
import type { Subscription } from 'rxjs';
import { IntensityScale, type IntensityState } from './intensity';

/** The range taken for a bike that has not reported one. */
const ASSUMED_RANGE: ResistanceRange = { min: 1, max: 32 };

/** Keeps a level within the range the bike reports: the nearest end, if it is outside. */
export function clampToRange(level: number, range: ResistanceRange): number {
  return Math.min(range.max, Math.max(range.min, level));
}

/**
 * The target resistance the bike is sent for a segment: the route's value, scaled by the
 * intensity level if it is a work segment, then kept within the bike's range. The controller
 * sends this and the ride screen shows it, so the two never differ.
 */
export function sentTarget(
  entry: Pick<TimelineEntry, 'kind' | 'targetResistance'>,
  level: number,
  range: ResistanceRange | null,
): number {
  return clampToRange(IntensityScale.target(entry, level), range ?? ASSUMED_RANGE);
}

/** The bike link, as far as the controller uses it. */
export interface ResistanceTarget {
  readonly range: Signal<ResistanceRange | null>;
  setTargetResistance(level: number): Promise<void>;
}

/**
 * Puts the route's resistance on the bike, and is the only caller of
 * `BikeLink.setTargetResistance`. At each segment start it sends that segment's target, scaled
 * by the intensity level if it is a work segment and clamped to the bike's range, in the same
 * tick. A change of level during a work segment is sent at once. The engine starts no segment
 * while the ride is paused or over, so nothing is sent then; a change of level made meanwhile
 * is held until the ride runs again. When a bike that dropped comes back it sends the current
 * segment's target again. When the ride ends, finished or early, it sets the bike to the lowest
 * resistance of its range, once.
 */
export class ResistanceController {
  private readonly listening: Subscription[];
  /** The level changed while the ride was not running: send the target once it runs again. */
  private held = false;

  constructor(
    private readonly engine: Pick<
      RideEngineContract,
      'segmentStarted' | 'ended' | 'reconnected' | 'second' | 'entry' | 'state'
    >,
    private readonly intensity: Pick<IntensityState, 'level' | 'changed'>,
    private readonly link: ResistanceTarget,
  ) {
    this.listening = [
      engine.segmentStarted.subscribe((entry) => this.sendFor(entry)),
      engine.ended.subscribe(() => this.release()),
      // A bike that dropped has forgotten its target: send the current segment's again.
      engine.reconnected.subscribe(() => this.sendCurrent()),
      intensity.changed.subscribe(() => this.onLevelChanged()),
      engine.second.subscribe(() => {
        if (!this.held) return;
        this.held = false;
        this.onLevelChanged();
      }),
    ];
  }

  /** Sets the bike to its lowest resistance: the ride is over and the rider can spin down. */
  release(): void {
    this.held = false;
    this.send((this.link.range() ?? ASSUMED_RANGE).min);
  }

  /** Stops following the ride; the controller's owner calls it on leaving. */
  dispose(): void {
    this.listening.forEach((subscription) => subscription.unsubscribe());
    this.listening.length = 0;
  }

  /** The level scales work segments only, so only a work segment under way is sent again. */
  private onLevelChanged(): void {
    const state = this.engine.state();
    if (state === 'paused' || state === 'reconnecting') {
      this.held = true;
      return;
    }
    if (state === 'running' && this.engine.entry()?.kind === 'work') this.sendCurrent();
  }

  private sendCurrent(): void {
    const entry = this.engine.entry();
    if (entry) this.sendFor(entry);
  }

  private sendFor(entry: TimelineEntry): void {
    this.held = false;
    this.send(sentTarget(entry, this.intensity.level(), this.link.range()));
  }

  private send(level: number): void {
    // A bike that cannot be written to has dropped; the link says so, and the next segment
    // start, or the reconnect, sends the target again.
    this.link.setTargetResistance(level).catch(() => undefined);
  }
}
