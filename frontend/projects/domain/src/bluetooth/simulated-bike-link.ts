import { signal } from '@angular/core';
import {
  type BikeLink,
  BikeLinkError,
  type BleState,
  type Clock,
  type ResistanceRange,
} from '@quest/api';
import { FrameDecoder } from '../protocol/frame-decoder';
import { FrameEncoder } from '../protocol/frame-encoder';
import { KeepaliveTimer } from './keepalive-timer';
import { ReconnectPolicy } from './reconnect-policy';
import { SimulatedBike } from './simulated-bike';

const NAME = 'Simulated bike';

/**
 * The link bound when Quest opens with `?simulate`. It runs the same start-up exchange as the real
 * link, in the same bytes, against a model of the bike, so every feature runs without hardware.
 */
export class SimulatedBikeLink implements BikeLink {
  /** The bike on the other end, for tests and demos to pedal and to drop. */
  readonly bike: SimulatedBike;

  private readonly state = signal<BleState>('disconnected');
  private readonly name = signal<string | null>(null);
  private readonly reportedRange = signal<ResistanceRange | null>(null);
  private readonly reportedResistance = signal<number | null>(null);
  private readonly reportedCadence = signal(0);

  readonly ble = this.state.asReadonly();
  readonly bikeName = this.name.asReadonly();
  readonly range = this.reportedRange.asReadonly();
  readonly resistance = this.reportedResistance.asReadonly();
  readonly cadence = this.reportedCadence.asReadonly();

  private readonly keepalive: KeepaliveTimer;
  private readonly retry: ReconnectPolicy;
  private reconnecting: Promise<void> | null = null;
  readonly reconnectDeadline: BikeLink['reconnectDeadline'];

  constructor(clock: Clock) {
    this.bike = new SimulatedBike(clock);
    this.keepalive = new KeepaliveTimer(clock, () => this.bike.write(FrameEncoder.keepalive()));
    this.retry = new ReconnectPolicy(clock, async () => {
      if (!this.startUp()) throw new Error('The simulated bike is away');
    });
    this.reconnectDeadline = this.retry.deadline;
  }

  async connect(): Promise<void> {
    if (this.state() === 'connected') return;
    this.state.set('connecting');
    if (!this.startUp()) {
      this.release();
      throw new BikeLinkError('failed');
    }
  }

  async reconnect(): Promise<void> {
    if (this.state() === 'connected') return;
    if (this.state() === 'disconnected') throw new BikeLinkError('lost');
    return this.reach();
  }

  /** Tries to reach the bike for 60 seconds, as the real link does; then it is disconnected. */
  private reach(): Promise<void> {
    this.state.set('reconnecting');
    return (this.reconnecting ??= this.retry.start().then(
      () => {
        this.reconnecting = null;
      },
      () => {
        this.release();
        throw new BikeLinkError('lost');
      },
    ));
  }

  async setTargetResistance(level: number): Promise<void> {
    if (this.state() !== 'connected') throw new BikeLinkError('lost');
    this.bike.write(FrameEncoder.setResistance(level));
  }

  async disconnect(): Promise<void> {
    this.release();
  }

  /** The start-up exchange: `A1`, `A3`, `B0`. The link is connected once the range is known. */
  private startUp(): boolean {
    if (!this.bike.available) return false;
    this.reportedRange.set(null);
    this.bike.attach(
      (frame) => this.onNotification(frame),
      () => this.onDropped(),
    );
    this.bike.write(FrameEncoder.deviceInfoRequest());
    this.bike.write(FrameEncoder.rangeRequest());
    this.bike.write(FrameEncoder.startStream());
    if (!this.reportedRange()) return false;
    this.name.set(NAME);
    this.state.set('connected');
    this.keepalive.start();
    return true;
  }

  private onNotification(view: DataView): void {
    const frame = FrameDecoder.decode(view);
    switch (frame?.kind) {
      case 'range':
        this.reportedRange.set({ min: frame.min, max: frame.max });
        break;
      case 'resistance':
        this.reportedResistance.set(frame.resistance);
        break;
      case 'workout':
        this.reportedCadence.set(frame.cadence);
        break;
    }
  }

  private onDropped(): void {
    this.keepalive.stop();
    if (this.state() === 'disconnected') return;
    this.reportedCadence.set(0);
    this.reach().catch(() => undefined);
  }

  private release(): void {
    this.retry.stop();
    this.reconnecting = null;
    this.keepalive.stop();
    this.bike.detach();
    this.state.set('disconnected');
    this.name.set(null);
    this.reportedRange.set(null);
    this.reportedResistance.set(null);
    this.reportedCadence.set(0);
  }
}
