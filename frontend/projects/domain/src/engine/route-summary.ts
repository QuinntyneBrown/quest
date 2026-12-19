import type { Route } from '@quest/api';
import { RouteTimeline } from './route-timeline';

/** What a route card says about a route. */
export interface RouteSummary {
  /** The length of the ride, to the nearest minute. */
  readonly minutes: number;
  readonly laps: number;
  /** How many work segments the whole ride has. */
  readonly workSegments: number;
  /** The profile in words, for those who cannot see it. */
  readonly profile: string;
}

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Sums a route up for a card: its minutes, laps and work segments, and its profile in words. */
export function routeSummary(route: Route): RouteSummary {
  const timeline = RouteTimeline.of(route);
  const lapSegments = timeline.entries.filter((entry) => entry.lap === 1).length;
  const first = timeline.entries[0];
  const last = timeline.entries[timeline.entries.length - 1];
  const parts = [
    ...(first?.kind === 'warm-up' ? ['warm-up'] : []),
    `${count(route.laps, 'lap')} of ${count(lapSegments, 'segment')}`,
    ...(last?.kind === 'cool-down' ? ['cool-down'] : []),
  ];
  return {
    minutes: Math.round(timeline.length / 60),
    laps: route.laps,
    workSegments: timeline.entries.filter((entry) => entry.kind === 'work').length,
    profile: `${route.name}: ${parts.join(', then ')}`,
  };
}
