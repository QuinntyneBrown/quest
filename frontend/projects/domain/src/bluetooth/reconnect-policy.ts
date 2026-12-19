import { signal } from '@angular/core';
import type { Clock } from '@quest/api';

/** How long a link keeps trying to reach a bike that dropped. */
export const RECONNECT_WINDOW_MS = 60_000;
/** The waits before the first attempts; after them every wait is the last of these. */
const BACK_OFF_MS = [1000, 2000, 4000, 5000];

/**
 * Tries to reach a bike that dropped: after 1, 2 and 4 seconds, then every 5, until an attempt
 * succeeds or 60 seconds have passed. `start()` resolves when an attempt succeeds and rejects
 * when the window closes. It holds a timer only while it is trying.
 */
export class ReconnectPolicy {
  private readonly closes = signal<number | null>(null);
  private cancel: (() => void)[] = [];
  /** Tells one run from the next, so a run that was stopped settles nothing. */
  private run = 0;

  /** When the window closes, on the clock; `null` while the policy is not trying. */
  readonly deadline = this.closes.asReadonly();

  constructor(
    private readonly clock: Clock,
    private readonly attempt: () => Promise<void>,
  ) {}

  start(): Promise<void> {
    this.stop();
    const run = ++this.run;
    this.closes.set(this.clock.now() + RECONNECT_WINDOW_MS);
    return new Promise<void>((resolve, reject) => {
      const finish = (settle: () => void) => {
        if (run !== this.run) return;
        this.stop();
        settle();
      };
      this.after(RECONNECT_WINDOW_MS, () => finish(reject));
      const tryAfter = (step: number) =>
        this.after(BACK_OFF_MS[Math.min(step, BACK_OFF_MS.length - 1)], () => {
          this.attempt().then(
            () => finish(resolve),
            () => run === this.run && tryAfter(step + 1),
          );
        });
      tryAfter(0);
    });
  }

  /** Stops trying. The promise of the run that was under way never settles. */
  stop(): void {
    this.run++;
    this.cancel.forEach((cancel) => cancel());
    this.cancel = [];
    this.closes.set(null);
  }

  /** Calls `fn` once, `ms` from now, unless the policy is stopped first. */
  private after(ms: number, fn: () => void): void {
    const cancel = this.clock.every(ms, () => {
      cancel();
      this.cancel = this.cancel.filter((other) => other !== cancel);
      fn();
    });
    this.cancel.push(cancel);
  }
}
