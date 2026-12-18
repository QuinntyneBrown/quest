/** The longest name a rider may have, in characters. */
export const RIDER_NAME_MAX = 30;

/** Why a rider's name was refused, with what a message needs to say so. */
export interface RiderNameRefusal {
  readonly code: 'empty' | 'too-long' | 'duplicate';
  /** The length of the name once trimmed, in characters as a person counts them. */
  readonly length: number;
  /** For a duplicate, the name of the rider already on the device. */
  readonly existing: string | null;
}

/** Two names are the same rider's when they differ only in capitals and spaces. */
const key = (name: string) => name.toLowerCase().replace(/\s+/g, '');

/**
 * Checks a new rider's name against the riders on the device. It refuses an empty name, one
 * over 30 characters, and one that matches an existing name apart from capitals and spaces;
 * `null` means the name is fine.
 */
export function validateRiderName(
  name: string,
  existing: readonly string[],
): RiderNameRefusal | null {
  const trimmed = name.trim();
  const length = [...trimmed].length;
  if (!length) return { code: 'empty', length, existing: null };
  if (length > RIDER_NAME_MAX) return { code: 'too-long', length, existing: null };
  const same = existing.find((other) => key(other) === key(trimmed));
  return same === undefined ? null : { code: 'duplicate', length, existing: same };
}
