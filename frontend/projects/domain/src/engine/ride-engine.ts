import { type Signal, signal } from '@angular/core';
import {
  type BleState,
  type Clock,
  type RideEngineContract,
  RideEngineError,
  type RideSecond,
  type RideState,
  type Route,
  type TimelineEntry,
} from '@quest/api';
import { Subject } from 'rxjs';
import { RouteTimeline } from './route-timeline';

const TICK_MS = 1000;

/**
 * Runs a ride: a state machine over `RideState` that ticks once a second on the clock. Each
 * tick completes one second of the ride, reports it, and starts the next stretch of the route
 * when the second crosses into it; after the last stretch the ride is finished. It holds one
 * timer, only while the ride is running.
 */
export class RideEngine implements RideEngineContract {
  private readonly rideState = signal<RideState>('ready');
  private readonly seconds = signal(0);
  private readonly current = signal<TimelineEntry | null>(null);
  private readonly timeline = signal<RouteTimeline | null>(null);
  private readonly allEntries = signal<readonly TimelineEntry[]>([]);
  private readonly fullLength = signal(0);
  private readonly startedSegments = new Subject<TimelineEntry>();
  private readonly completedSeconds = new Subject<RideSecond>();
  private readonly endings = new Subject<'finished' | 'ended-early'>();
  private stopTicking: (() => void) | null = null;

  readonly state = this.rideState.asReadonly();
  readonly elapsed = this.seconds.asReadonly();
  readonly entry = this.current.asReadonly();
  readonly entries = this.allEntries.asReadonly();
  readonly length = this.fullLength.asReadonly();
  readonly segmentStarted = this.startedSegments.asObservable();
  readonly second = this.completedSeconds.asObservable();
  readonly ended = this.endings.asObservable();

  constructor(
    private readonly clock: Clock,
    /** The bike link, as far as the engine reads it: a ride starts only on a connected bike. */
    private readonly link: { readonly ble: Signal<BleState> },
  ) {}

  start(route: Route): void {
    if (this.rideState() !== 'ready') throw new RideEngineError('already-started');
    if (this.link.ble() !== 'connected') throw new RideEngineError('not-connected');
    const timeline = RouteTimeline.of(route);
    const first = timeline.entries[0] ?? null;
    this.timeline.set(timeline);
    this.allEntries.set(timeline.entries);
    this.fullLength.set(timeline.length);
    this.seconds.set(0);
    this.current.set(first);
    this.rideState.set('running');
    if (first) this.startedSegments.next(first);
    this.run();
  }

  pause(): void {
    if (this.rideState() !== 'running') return;
    this.halt();
    this.rideState.set('paused');
  }

  resume(): void {
    if (this.rideState() !== 'paused') return;
    this.rideState.set('running');
    this.run();
  }

  end(): void {
    const state = this.rideState();
    if (state !== 'running' && state !== 'paused' && state !== 'reconnecting') return;
    this.finish('ended-early');
  }

  /** Stops the clock and lets go of everyone listening; the engine's owner calls it on leaving. */
  dispose(): void {
    this.halt();
    this.startedSegments.complete();
    this.completedSeconds.complete();
    this.endings.complete();
  }

  private finish(state: 'finished' | 'ended-early'): void {
    this.halt();
    this.rideState.set(state);
    this.endings.next(state);
  }

  private run(): void {
    this.stopTicking ??= this.clock.every(TICK_MS, () => this.tick());
  }

  private halt(): void {
    this.stopTicking?.();
    this.stopTicking = null;
  }

  /** One second has been ridden. */
  private tick(): void {
    const timeline = this.timeline();
    const ridden = this.current();
    if (!timeline || !ridden) return;
    const elapsed = this.seconds() + 1;
    this.seconds.set(elapsed);
    this.completedSeconds.next({ elapsed, entry: ridden });
    if (elapsed >= timeline.length) {
      this.finish('finished');
      return;
    }
    const next = timeline.at(elapsed);
    if (next && next !== ridden) {
      this.current.set(next);
      this.startedSegments.next(next);
    }
  }
}
