import { InjectionToken } from '@angular/core';

/** Time, as Quest reads it. Every time-driven rule runs on it, so unit tests never sleep. */
export interface Clock {
  /** Milliseconds since the epoch. */
  now(): number;
  /** Calls `fn` every `ms` milliseconds until the returned function is called. */
  every(ms: number, fn: () => void): () => void;
}

export const CLOCK = new InjectionToken<Clock>('CLOCK');
