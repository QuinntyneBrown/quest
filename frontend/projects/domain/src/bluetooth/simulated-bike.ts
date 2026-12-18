import type { Clock, ResistanceRange } from '@quest/api';
import { type BikeCommand, BikeFrameEncoder, CommandDecoder } from '../protocol/bike-side';

const RANGE: ResistanceRange = { min: 1, max: 32 };
const STREAM_INTERVAL_MS = 1000;
const RECEIVED_KEPT = 32;

/**
 * A model of the bike for `?simulate` and for tests: it reads the commands written to it and
 * answers with the frames a real bike notifies. A test turns its pedals with `cadence` and takes
 * it out of range with `drop()`.
 */
export class SimulatedBike {
  /** The cadence the bike is pedalled at, in rpm. */
  cadence = 80;

  private level = RANGE.min;
  private present = true;
  private elapsedSeconds = 0;
  private revolutions = 0;
  private stopStream: (() => void) | null = null;
  private notify: ((frame: DataView) => void) | null = null;
  private dropped: (() => void) | null = null;
  private readonly commands: BikeCommand[] = [];

  constructor(private readonly clock: Clock) {}

  /** The latest commands the bike received, oldest first; bounded, so a long ride cannot grow it. */
  get received(): readonly BikeCommand[] {
    return this.commands;
  }

  /** Whether the bike is in range. */
  get available(): boolean {
    return this.present;
  }

  /** Subscribes one client to the bike's notifications and to its dropping out. */
  attach(notify: (frame: DataView) => void, dropped: () => void): void {
    this.notify = notify;
    this.dropped = dropped;
  }

  /** Unsubscribes the client and stops the stream. */
  detach(): void {
    this.silence();
    this.notify = null;
    this.dropped = null;
  }

  /** Takes one written frame, as the bike's write characteristic does. */
  write(bytes: Uint8Array): void {
    const command = this.present ? CommandDecoder.decode(bytes) : null;
    if (!command) return;
    this.commands.push(command);
    if (this.commands.length > RECEIVED_KEPT) this.commands.shift();
    switch (command.kind) {
      case 'rangeRequest':
        this.send(BikeFrameEncoder.range(RANGE));
        break;
      case 'startStream':
        this.startStream();
        break;
      case 'setResistance':
        this.level = Math.min(RANGE.max, Math.max(RANGE.min, command.level));
        this.send(BikeFrameEncoder.resistance(this.level));
        break;
    }
  }

  /** The bike goes out of range: the stream stops and the client is told. */
  drop(): void {
    this.present = false;
    this.silence();
    this.dropped?.();
  }

  /** The bike is in range again; it keeps the resistance it had. */
  comeBack(): void {
    this.present = true;
  }

  private startStream(): void {
    this.silence();
    this.elapsedSeconds = 0;
    this.send(BikeFrameEncoder.resistance(this.level));
    this.stopStream = this.clock.every(STREAM_INTERVAL_MS, () => {
      this.elapsedSeconds = (this.elapsedSeconds + 1) % 0x10000;
      this.revolutions += this.cadence / 60;
      this.send(
        BikeFrameEncoder.workout({
          elapsedSeconds: this.elapsedSeconds,
          revolutions: Math.floor(this.revolutions),
          cadence: this.cadence,
        }),
      );
    });
  }

  private silence(): void {
    this.stopStream?.();
    this.stopStream = null;
  }

  private send(bytes: Uint8Array<ArrayBuffer>): void {
    this.notify?.(new DataView(bytes.buffer));
  }
}
