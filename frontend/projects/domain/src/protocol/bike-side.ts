import { FrameType, MARKER, frame } from './frame';

// The bike's side of the exchange, for the simulated bike: it reads the commands Quest writes and
// builds the frames a bike notifies, so the simulated link runs through the same bytes as a real one.

/** A command Quest wrote to the bike. */
export type BikeCommand =
  | { readonly kind: 'keepalive' | 'deviceInfoRequest' | 'rangeRequest' | 'startStream' }
  | { readonly kind: 'setResistance'; readonly level: number };

const SIMPLE = new Map<number, { kind: Exclude<BikeCommand['kind'], 'setResistance'>; n: number }>([
  [FrameType.keepalive, { kind: 'keepalive', n: 1 }],
  [FrameType.deviceInfo, { kind: 'deviceInfoRequest', n: 0 }],
  [FrameType.range, { kind: 'rangeRequest', n: 0 }],
  [FrameType.startStream, { kind: 'startStream', n: 1 }],
]);

function valid(bytes: Uint8Array, payloadLength: number): boolean {
  if (bytes.length !== payloadLength + 4 || bytes[0] !== MARKER || bytes[2] !== payloadLength)
    return false;
  const sum = bytes.subarray(0, -1).reduce((total, byte) => total + byte, 0) % 256;
  return sum === bytes[bytes.length - 1];
}

/** Reads a command as the bike would: a frame that is not a whole, valid command is `null`. */
export const CommandDecoder = {
  decode(bytes: Uint8Array): BikeCommand | null {
    if (bytes[1] === FrameType.setResistance)
      return valid(bytes, 1) ? { kind: 'setResistance', level: bytes[3] } : null;
    const simple = SIMPLE.get(bytes[1]);
    return simple && valid(bytes, simple.n) ? { kind: simple.kind } : null;
  },
} as const;

const bigEndian = (value: number, size: number) =>
  Array.from({ length: size }, (_, i) => (value >>> (8 * (size - 1 - i))) & 0xff);

/** Builds the frames a bike notifies. */
export const BikeFrameEncoder = {
  /** `D2`: the bike's resistance. */
  resistance: (level: number) => frame(FrameType.resistance, [level]),

  /** `D1`: elapsed seconds, cumulative revolutions and cadence in rpm. */
  workout: (data: { elapsedSeconds: number; revolutions: number; cadence: number }) =>
    frame(FrameType.workout, [
      ...bigEndian(data.elapsedSeconds, 2),
      ...bigEndian(data.revolutions, 4),
      ...bigEndian(data.cadence, 2),
      0x00,
    ]),

  /** The `A3` reply: the highest level, then the lowest. */
  range: (range: { min: number; max: number }) => frame(FrameType.range, [range.max, range.min]),
} as const;
