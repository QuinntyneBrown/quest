import type { Clock } from '@quest/api';

/** The real clock. */
export class SystemClock implements Clock {
  now(): number {
    return Date.now();
  }

  every(ms: number, fn: () => void): () => void {
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  }
}
