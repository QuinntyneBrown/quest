import { type BikeFrame, FrameType, MARKER } from './frame';

const WORKOUT_LENGTH = 13;
const RESISTANCE_LENGTH = 5;
const RANGE_LENGTH = 6;

/**
 * Reads one notification from the bike. A frame is identified by its marker, its type and its
 * total length; anything else (a wrong marker or length, `D0`, an unknown type) is `null`, never
 * an error. Incoming checksums are not checked, as the protocol document records.
 */
export const FrameDecoder = {
  decode(view: DataView): BikeFrame | null {
    if (view.byteLength < 4 || view.getUint8(0) !== MARKER) return null;
    switch (view.getUint8(1)) {
      case FrameType.workout:
        if (view.byteLength !== WORKOUT_LENGTH) return null;
        return {
          kind: 'workout',
          elapsedSeconds: view.getUint16(3),
          revolutions: view.getUint32(5),
          cadence: view.getUint16(9),
        };
      case FrameType.resistance:
        if (view.byteLength !== RESISTANCE_LENGTH) return null;
        return { kind: 'resistance', resistance: view.getUint8(3) };
      case FrameType.range:
        if (view.byteLength !== RANGE_LENGTH) return null;
        return { kind: 'range', min: view.getUint8(4), max: view.getUint8(3) };
      default:
        return null;
    }
  },
} as const;
