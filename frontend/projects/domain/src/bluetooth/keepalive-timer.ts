import type { Clock } from '@quest/api';

/** The bike drops a link that falls silent for longer than this. */
const KEEPALIVE_MS = 1000;

/**
 * The link's heartbeat: while started it calls `write` once a second on the clock. A link starts
 * it when the bike is connected and stops it when the link closes, so no keepalive is ever
 * queued against a bike that is gone.
 */
export class KeepaliveTimer {
  private cancel: (() => void) | null = null;

  constructor(
    private readonly clock: Clock,
    private readonly write: () => void,
  ) {}

  start(): void {
    this.cancel ??= this.clock.every(KEEPALIVE_MS, () => {
      try {
        this.write();
      } catch {
        // A beat that could not be written is not made up; the next one is tried in its turn.
      }
    });
  }

  stop(): void {
    this.cancel?.();
    this.cancel = null;
  }
}
