import type { TimelineEntry } from '@quest/api';

/** The last seconds of a segment, in which the screen counts down to the next. */
const COUNTDOWN_SECONDS = 3;

/** What the ride screen reads off a ride at one second of it. */
export interface RideReadout {
  /** The stretch of the route being ridden; the last one, once the ride is over. */
  readonly entry: TimelineEntry;
  /** The stretch that comes next; `null` when the ride ends after this one. */
  readonly next: TimelineEntry | null;
  /** The seconds left in the current segment. */
  readonly segmentLeft: number;
  /** The share of the current segment still to ride, from 1 down to 0. */
  readonly segmentShare: number;
  /** Whether the segment is in its last 3 seconds. */
  readonly countdown: boolean;
  /** The seconds left in the ride. */
  readonly rideLeft: number;
  /** The length of the ride, in seconds. */
  readonly length: number;
  /** Where the rider is among the laps: "Lap 1 of 3 next", "Lap 2 of 3" or "Cool-down". */
  readonly lap: string;
}

/**
 * Reads a ride at a second of it: the segment, what is left of it and of the ride, what comes
 * next and the lap in words. `null` before a ride has a timeline.
 */
export function rideReadout(
  entries: readonly TimelineEntry[],
  elapsed: number,
): RideReadout | null {
  const last = entries[entries.length - 1];
  if (!last) return null;
  const length = last.start + last.seconds;
  const entry = entries.find((candidate) => elapsed < candidate.start + candidate.seconds) ?? last;
  const segmentLeft = Math.max(0, entry.start + entry.seconds - elapsed);
  const laps = entries.reduce((most, candidate) => Math.max(most, candidate.lap), 0);
  // Outside the laps a ride is either still warming up, with lap 1 to come, or cooling down.
  const lap = entry.lap
    ? `Lap ${entry.lap} of ${laps}`
    : entries.some((candidate) => candidate.lap > 0 && candidate.start > entry.start)
      ? `Lap 1 of ${laps} next`
      : 'Cool-down';
  return {
    entry,
    next: entries[entry.index + 1] ?? null,
    segmentLeft,
    segmentShare: segmentLeft / entry.seconds,
    countdown: segmentLeft > 0 && segmentLeft <= COUNTDOWN_SECONDS,
    rideLeft: Math.max(0, length - elapsed),
    length,
    lap,
  };
}
