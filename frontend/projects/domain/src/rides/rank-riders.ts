import type { ClosedRide } from '@quest/api';

/**
 * Ranks riders by their best: `bests` holds one ride for each rider, their best on the route.
 * The most work energy is first; riders level on work energy are ranked by who set it first.
 * A rider with no best is simply not among them. The first place is 1.
 */
export function rankRiders(bests: readonly ClosedRide[]): { place: number; best: ClosedRide }[] {
  return [...bests]
    .sort(
      (a, b) =>
        b.summary.workEnergyKj - a.summary.workEnergyKj ||
        a.startedAt - b.startedAt ||
        // Two bests set in the same millisecond keep one order, whatever order they came in.
        a.id.localeCompare(b.id),
    )
    .map((best, index) => ({ place: index + 1, best }));
}

/** A place in words: 1st, 2nd, 3rd, 4th, 11th, 21st. */
export function ordinal(place: number): string {
  const tens = place % 100;
  const suffix = tens >= 11 && tens <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][place % 10] ?? 'th');
  return `${place}${suffix}`;
}
