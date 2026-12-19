/**
 * How far the rider moves through the scenery for one turn of the cranks, in metres. It is the
 * roll-out of a middling road gear (about 50 × 17 on a 700c wheel), so that 90 rpm reads as
 * about 32 km/h. It sets how fast the scenery goes by and nothing else: no power, output or
 * best is worked out from it.
 */
export const METRES_PER_REVOLUTION = 6;

/**
 * The rider's speed through the scenery, in metres a second, for a cadence in rpm: nothing at
 * 0 rpm, and more the faster they pedal. A cadence that is not a number above 0 is no speed.
 */
export function speedFromCadence(cadence: number): number {
  return Number.isFinite(cadence) && cadence > 0 ? (cadence / 60) * METRES_PER_REVOLUTION : 0;
}
