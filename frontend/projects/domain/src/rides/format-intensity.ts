import { formatClock } from '../engine/format-clock';
import { INTENSITY_START } from '../engine/intensity';

/**
 * The intensity a ride was ridden at, in words: "Intensity 5", or with each change and the time
 * it was made, "Intensity 5 → 7 at 12:30 → 8 at 20:00". Every ride starts at the default. The
 * record keeps every press; here presses within one second read as the level they ended on.
 */
export function formatIntensity(
  log: readonly { readonly second: number; readonly level: number }[],
): string {
  // Several presses in one second are one change to the reader: the level they ended on.
  const settled = log.filter((change, index) => log[index + 1]?.second !== change.second);
  return (
    `Intensity ${INTENSITY_START}` +
    settled.map((change) => ` → ${change.level} at ${formatClock(change.second)}`).join('')
  );
}
