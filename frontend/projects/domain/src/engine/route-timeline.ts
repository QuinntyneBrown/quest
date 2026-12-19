import type { Route, Segment, SegmentKind } from '@quest/api';

/** One stretch of a ride, in the order it is ridden. */
export interface TimelineEntry {
  /** Its place in the ride, from 0. */
  readonly index: number;
  /** The second of the ride it starts at. */
  readonly start: number;
  readonly seconds: number;
  readonly kind: SegmentKind;
  readonly targetResistance: number;
  /** The lap it belongs to, from 1; 0 for the warm-up and the cool-down. */
  readonly lap: number;
}

/** A stretch of the ride for the lap ruler: the warm-up, one lap, or the cool-down. */
export interface TimelinePart {
  readonly label: string;
  readonly start: number;
  readonly seconds: number;
}

/**
 * A route as it is ridden: the warm-up once, the segments between it and the cool-down once
 * per lap, the cool-down once. The engine, the profile, the route strip, the lap read-out and
 * the personal best all read this.
 */
export class RouteTimeline {
  private constructor(
    readonly entries: readonly TimelineEntry[],
    /** The length of the ride, in seconds. */
    readonly length: number,
    readonly laps: number,
  ) {}

  static of(route: Route): RouteTimeline {
    const { segments, laps } = route;
    // The warm-up is the run of warm-up segments at the start; the cool-down is everything
    // from the first cool-down segment after it.
    const warmUpEnd = segments.findIndex((segment) => segment.kind !== 'warm-up');
    const lapStart = warmUpEnd < 0 ? segments.length : warmUpEnd;
    const coolDown = segments.findIndex(
      (segment, index) => index >= lapStart && segment.kind === 'cool-down',
    );
    const lapEnd = coolDown < 0 ? segments.length : coolDown;

    const entries: TimelineEntry[] = [];
    let start = 0;
    const add = (segment: Segment, lap: number) => {
      entries.push({ index: entries.length, start, lap, ...segment });
      start += segment.seconds;
    };
    segments.slice(0, lapStart).forEach((segment) => add(segment, 0));
    for (let lap = 1; lap <= laps; lap++)
      segments.slice(lapStart, lapEnd).forEach((segment) => add(segment, lap));
    segments.slice(lapEnd).forEach((segment) => add(segment, 0));
    return new RouteTimeline(entries, start, laps);
  }

  /** The ride divided into its warm-up, each lap and its cool-down, in order. */
  get parts(): TimelinePart[] {
    const parts: TimelinePart[] = [];
    let seenLap = false;
    for (const entry of this.entries) {
      const label = entry.lap ? `Lap ${entry.lap}` : seenLap ? 'Cool-down' : 'Warm-up';
      seenLap ||= entry.lap > 0;
      const last = parts[parts.length - 1];
      if (last?.label === label)
        parts[parts.length - 1] = { ...last, seconds: last.seconds + entry.seconds };
      else parts.push({ label, start: entry.start, seconds: entry.seconds });
    }
    return parts;
  }

  /** The entry a second of the ride falls in, or `null` before the start and after the end. */
  at(second: number): TimelineEntry | null {
    if (second < 0 || second >= this.length) return null;
    let low = 0;
    let high = this.entries.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (this.entries[middle].start <= second) low = middle;
      else high = middle - 1;
    }
    return this.entries[low] ?? null;
  }
}
