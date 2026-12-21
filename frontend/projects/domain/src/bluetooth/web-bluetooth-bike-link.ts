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

// The Echelon GATT service and its two characteristics (docs/protocol/echelon-ble-frames.md).
const SERVICE = '0bf669f1-45f2-11e7-9598-0800200c9a66';
const WRITE = '0bf669f2-45f2-11e7-9598-0800200c9a66';
const NOTIFY = '0bf669f4-45f2-11e7-9598-0800200c9a66';

/** The least time between two start-up writes. */
const START_UP_GAP_MS = 300;
/** How long to wait for the bike's answer to the range request before assuming its range. */
const RANGE_WAIT_MS = 2000;
/**
 * The range of an Echelon bike. The packet capture holds no answer to the range request, so a
 * bike that stays silent is taken to have this range and the rider can still ride.
 */
const ASSUMED_RANGE: ResistanceRange = { min: 1, max: 32 };

// As much of Web Bluetooth as the link uses, so that no global type is needed.
interface Characteristic extends EventTarget {
  readonly value?: DataView | null;
  writeValueWithResponse?(data: Uint8Array<ArrayBuffer>): Promise<void>;
  startNotifications?(): Promise<unknown>;
  stopNotifications?(): Promise<unknown>;
}
interface Gatt {
  readonly connected: boolean;
  connect(): Promise<Gatt>;
  disconnect(): void;
  getPrimaryService(
    uuid: string,
  ): Promise<{ getCharacteristic(uuid: string): Promise<Characteristic> }>;
}
interface Device extends EventTarget {
  readonly name?: string;
  readonly gatt?: Gatt;
}
interface Bluetooth {
  requestDevice(options: {
    filters: ({ services: string[] } | { namePrefix: string })[];
    optionalServices: string[];
  }): Promise<Device>;
}

const browserBluetooth = () =>
  (globalThis.navigator as { bluetooth?: Bluetooth } | undefined)?.bluetooth;

/**
 * The link to a real bike over Web Bluetooth, and with `support/` the only code that touches
 * `navigator.bluetooth`. Every write goes through one queue, so two frames never interleave.
 * Whatever it acquires (listeners, timers, the GATT connection) it gives back in `disconnect()`.
 */
export class WebBluetoothBikeLink implements BikeLink {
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

  private device: Device | null = null;
  private writer: Characteristic | null = null;
  private notifier: Characteristic | null = null;
  /** Removes every listener of the open link at once. */
  private listeners: AbortController | null = null;
  /** The writes still to be made, in order. */
  private queue: Promise<void> = Promise.resolve();
  private readonly timers = new Set<() => void>();
  private rangeArrived: (() => void) | null = null;
  private readonly keepalive: KeepaliveTimer;
  /** Reaches a bike that dropped, on the remembered device, so the picker never opens. */
  private readonly retry: ReconnectPolicy;
  /** The window of attempts under way, shared by a drop and a call to `reconnect()`. */
  private reconnecting: Promise<void> | null = null;
  readonly reconnectDeadline: BikeLink['reconnectDeadline'];

  constructor(
    private readonly clock: Clock,
    private readonly bluetooth: () => Bluetooth | undefined = browserBluetooth,
  ) {
    // A keepalive joins the one write queue, so it never interleaves with another frame. One
    // that fails is dropped: the bike's own disconnect event says when the link is gone.
    this.keepalive = new KeepaliveTimer(clock, () => {
      this.write(FrameEncoder.keepalive()).catch(() => undefined);
    });
    this.retry = new ReconnectPolicy(clock, () => {
      if (!this.device) throw new Error('No bike to reach');
      return this.open(this.device);
    });
    this.reconnectDeadline = this.retry.deadline;
  }

  async connect(): Promise<void> {
    if (this.state() === 'connected') return;
    const bluetooth = this.bluetooth();
    if (!bluetooth) throw new BikeLinkError('unsupported');
    this.state.set('connecting');
    try {
      // EX-3 bikes can advertise 0bf669f0 instead of the control service.
      // A name match still needs permission for the control service after selection.
      this.device = await bluetooth.requestDevice({
        filters: [{ services: [SERVICE] }, { namePrefix: 'ECH' }],
        optionalServices: [SERVICE],
      });
    } catch (error) {
      this.release();
      // The browser reports a picker closed without a choice as NotFoundError.
      const cancelled = (error as { name?: string } | null)?.name === 'NotFoundError';
      throw new BikeLinkError(cancelled ? 'cancelled' : 'failed');
    }
    this.name.set(this.device.name || 'Bike');
    try {
      await this.open(this.device);
    } catch {
      this.release();
      throw new BikeLinkError('failed');
    }
  }

  async reconnect(): Promise<void> {
    if (this.state() === 'connected') return;
    if (!this.device) throw new BikeLinkError('lost');
    return this.reach();
  }

  /**
   * Tries to reach the remembered bike for 60 seconds. When the window closes without it the
   * link is disconnected and the bike forgotten; the rider can connect again through the picker.
   */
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
    const range = this.reportedRange();
    if (this.state() !== 'connected' || !range) throw new BikeLinkError('lost');
    const clamped = Math.min(range.max, Math.max(range.min, Math.round(level)));
    try {
      await this.write(FrameEncoder.setResistance(clamped));
    } catch {
      throw new BikeLinkError('lost');
    }
  }

  async disconnect(): Promise<void> {
    const notifier = this.notifier;
    const gatt = this.device?.gatt;
    // Ending a ride queued the minimum resistance. Detach listeners now, but let
    // the captured writer finish before stopping notifications on the same GATT link.
    const writes = this.queue;
    this.release();
    try {
      await writes;
      if (gatt?.connected) await notifier?.stopNotifications?.();
    } catch {
      // The bike may already be gone; there is nothing left to stop.
    }
    gatt?.disconnect();
  }

  /** Opens GATT, subscribes, and runs the start-up exchange: `A1`, `A3`, `B0`. */
  private async open(device: Device): Promise<void> {
    this.close();
    const gatt = device.gatt;
    if (!gatt) throw new Error('The bike has no GATT server');
    const listeners = (this.listeners = new AbortController());
    const { signal } = listeners;
    const stillOpening = () => {
      if (signal.aborted) throw new Error('The link was closed while it was opening');
    };
    device.addEventListener('gattserverdisconnected', () => this.onDropped(), { signal });

    const service = await (await gatt.connect()).getPrimaryService(SERVICE);
    this.writer = await service.getCharacteristic(WRITE);
    const notifier = (this.notifier = await service.getCharacteristic(NOTIFY));
    notifier.addEventListener('characteristicvaluechanged', () => this.onNotification(), {
      signal,
    });
    await notifier.startNotifications?.();
    stillOpening();

    this.reportedRange.set(null);
    const range = new Promise<void>((resolve) => (this.rangeArrived = resolve));
    await this.write(FrameEncoder.deviceInfoRequest());
    await this.delay(START_UP_GAP_MS);
    stillOpening();
    await this.write(FrameEncoder.rangeRequest());
    await this.delay(START_UP_GAP_MS);
    stillOpening();
    await this.write(FrameEncoder.startStream());
    await Promise.race([range, this.delay(RANGE_WAIT_MS)]);
    stillOpening();
    this.rangeArrived = null;
    if (!this.reportedRange()) this.reportedRange.set(ASSUMED_RANGE);
    this.state.set('connected');
    this.keepalive.start();
  }

  /** Queues one frame behind those already waiting. A failed write does not block the next. */
  private write(bytes: Uint8Array<ArrayBuffer>): Promise<void> {
    const writer = this.writer;
    const written = this.queue.then(() => {
      if (!writer?.writeValueWithResponse) throw new Error('No bike to write to');
      return writer.writeValueWithResponse(bytes);
    });
    this.queue = written.catch(() => undefined);
    return written;
  }

  private onNotification(): void {
    const value = this.notifier?.value;
    const frame = value ? FrameDecoder.decode(value) : null;
    switch (frame?.kind) {
      case 'range':
        this.reportedRange.set({ min: frame.min, max: frame.max });
        this.rangeArrived?.();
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
    const wasConnected = this.state() === 'connected';
    this.close();
    // A bike that was connected is looked for again; nobody may be waiting on the outcome.
    if (wasConnected) this.reach().catch(() => undefined);
  }

  /** Waits on the clock; the wait ends early, without firing, if the link is closed. */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const cancel = this.clock.every(ms, () => {
        cancel();
        this.timers.delete(cancel);
        resolve();
      });
      this.timers.add(cancel);
    });
  }

  /** Lets go of the open link, keeping the device so it can be reconnected. */
  private close(): void {
    this.keepalive.stop();
    this.listeners?.abort();
    this.listeners = null;
    this.timers.forEach((cancel) => cancel());
    this.timers.clear();
    this.writer = null;
    this.notifier = null;
    this.rangeArrived = null;
    this.queue = Promise.resolve();
    this.reportedCadence.set(0);
  }

  /** Lets go of everything and forgets the bike. */
  private release(): void {
    this.retry.stop();
    this.reconnecting = null;
    this.close();
    this.device = null;
    this.state.set('disconnected');
    this.name.set(null);
    this.reportedRange.set(null);
    this.reportedResistance.set(null);
  }
}
