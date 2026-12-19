/** Where the rider is round the scenery's loop. */
export interface RideProgress {
  /** How many times the loop has been ridden right round. */
  readonly lap: number;
  /** How far round the loop the rider is this lap, in metres. */
  readonly along: number;
  /** That distance as a share of the loop, from 0 to 1. */
  readonly share: number;
}

/**
 * Turns the distance the rider has moved into where they are on a loop of a given length. The
 * part ridden this lap starts again each time the rider comes round to the start, as the 3D
 * scene does (L2-033 AC2).
 */
export function rideProgress(distance: number, loopLength: number): RideProgress {
  if (!Number.isFinite(distance) || distance <= 0 || !(loopLength > 0))
    return { lap: 0, along: 0, share: 0 };
  const lap = Math.floor(distance / loopLength);
  const along = distance - lap * loopLength;
  return { lap, along, share: along / loopLength };
}
