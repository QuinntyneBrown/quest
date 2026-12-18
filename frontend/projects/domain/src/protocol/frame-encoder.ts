import { FrameType, MARKER } from './frame';

function frame(type: number, payload: readonly number[]): Uint8Array<ArrayBuffer> {
  const bytes = [MARKER, type, payload.length, ...payload];
  return Uint8Array.from([...bytes, bytes.reduce((sum, byte) => sum + byte, 0) % 256]);
}

/** Builds the frames Quest writes to the bike, checksum included. */
export const FrameEncoder = {
  /** `A0`: sent once a second while connected. */
  keepalive: () => frame(FrameType.keepalive, [0x01]),

  /** `A1`: the first start-up command. */
  deviceInfoRequest: () => frame(FrameType.deviceInfo, []),

  /** `A3`: asks the bike for its lowest and highest resistance. */
  rangeRequest: () => frame(FrameType.range, []),

  /** `B0`: starts the bike's notifications; the last start-up command. */
  startStream: () => frame(FrameType.startStream, [0x01]),

  /**
   * `B1`: sets the bike to a target resistance. The level is one byte; clamping it to the bike's
   * range is the engine's rule, so a level that does not fit a byte is refused here.
   */
  setResistance(level: number): Uint8Array<ArrayBuffer> {
    if (!Number.isInteger(level) || level < 0 || level > 255)
      throw new RangeError('Target resistance must be a whole number from 0 to 255');
    return frame(FrameType.setResistance, [level]);
  },
} as const;
