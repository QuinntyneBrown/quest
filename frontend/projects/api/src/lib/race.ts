/** Where the rider stands against their personal best; `none` when the route has no best. */
export type RaceStanding = 'ahead' | 'behind' | 'level' | 'none';

/** The race with the rider's personal best, at this second of the route (L2-016). */
export interface RaceState {
  readonly state: RaceStanding;
  /** The ride's work energy less the best's at the same second, in kJ; 0 with no best. */
  readonly gapKj: number;
  /** The ride's work energy so far, in kJ. */
  readonly workKj: number;
  /** The best's work energy at the same second, in kJ; 0 with no best. */
  readonly bestKj: number;
  /** The best's work energy at its end, in kJ; 0 with no best. */
  readonly bestTotalKj: number;
}
