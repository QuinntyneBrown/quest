import type { Clock } from '@quest/api';

interface Timer {
  readonly ms: number;
  readonly fn: () => void;
  due: number;
}

/** A clock for unit tests: time moves only when `advance` is called. */
export class FakeClock implements Clock {
  private readonly timers = new Set<Timer>();

  constructor(private time = 0) {}

  /** How many timers are still running; 0 proves everything was released. */
  get pending(): number {
    return this.timers.size;
  }

  now(): number {
    return this.time;
  }

  every(ms: number, fn: () => void): () => void {
    const timer: Timer = { ms, fn, due: this.time + ms };
    this.timers.add(timer);
    return () => this.timers.delete(timer);
  }

  /** Moves time on by `ms`, calling each timer that falls due, in time order. */
  advance(ms: number): void {
    const end = this.time + ms;
    for (;;) {
      let next: Timer | null = null;
      for (const timer of this.timers)
        if (timer.due <= end && (!next || timer.due < next.due)) next = timer;
      if (!next) break;
      this.time = next.due;
      next.due += next.ms;
      next.fn();
    }
    this.time = end;
  }
}
