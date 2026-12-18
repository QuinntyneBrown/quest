// The Echelon frame (docs/protocol/echelon-ble-frames.md): the marker F0, a frame type, the
// payload length, the payload, and a checksum that is the sum of the bytes before it, mod 256.
// Command bytes are known in this folder only.

export const MARKER = 0xf0;

export const FrameType = {
  keepalive: 0xa0,
  deviceInfo: 0xa1,
  range: 0xa3,
  startStream: 0xb0,
  setResistance: 0xb1,
  workout: 0xd1,
  resistance: 0xd2,
} as const;

/** What the bike tells Quest in one notification. */
export type BikeFrame =
  | {
      readonly kind: 'workout';
      readonly elapsedSeconds: number;
      readonly revolutions: number;
      readonly cadence: number;
    }
  | { readonly kind: 'resistance'; readonly resistance: number }
  | { readonly kind: 'range'; readonly min: number; readonly max: number };

/** A whole frame: marker, type, payload length, payload, checksum. */
export function frame(type: number, payload: readonly number[]): Uint8Array<ArrayBuffer> {
  const bytes = [MARKER, type, payload.length, ...payload];
  return Uint8Array.from([...bytes, bytes.reduce((sum, byte) => sum + byte, 0) % 256]);
}
