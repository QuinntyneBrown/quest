import { BikeFrameEncoder, CommandDecoder } from './bike-side';
import { FrameDecoder } from './frame-decoder';
import { FrameEncoder } from './frame-encoder';

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
const view = (bytes: Uint8Array) => new DataView(bytes.buffer);

// The bike's side of the exchange, for the simulated bike: the documented bytes, the other way.
describe('BikeFrameEncoder', () => {
  it('encodes the documented D2, D1 and A3 reply bytes', () => {
    expect(hex(BikeFrameEncoder.resistance(12))).toBe('F0 D2 01 0C CF');
    expect(hex(BikeFrameEncoder.workout({ elapsedSeconds: 5, revolutions: 0, cadence: 80 }))).toBe(
      'F0 D1 09 00 05 00 00 00 00 00 50 00 1F',
    );
    expect(hex(BikeFrameEncoder.range({ min: 1, max: 32 }))).toBe('F0 A3 02 20 01 B6');
  });

  it('round-trips through the decoder', () => {
    const workout = { elapsedSeconds: 4944, revolutions: 70000, cadence: 258 };
    expect(FrameDecoder.decode(view(BikeFrameEncoder.workout(workout)))).toEqual({
      kind: 'workout',
      ...workout,
    });
  });
});

describe('CommandDecoder', () => {
  it.each([
    ['keepalive', FrameEncoder.keepalive()],
    ['deviceInfoRequest', FrameEncoder.deviceInfoRequest()],
    ['rangeRequest', FrameEncoder.rangeRequest()],
    ['startStream', FrameEncoder.startStream()],
  ] as const)('reads %s', (kind, bytes) => {
    expect(CommandDecoder.decode(bytes)).toEqual({ kind });
  });

  it('reads the target resistance of a set-resistance command', () => {
    expect(CommandDecoder.decode(FrameEncoder.setResistance(40))).toEqual({
      kind: 'setResistance',
      level: 40,
    });
  });

  it.each([
    ['a bad marker', [0xf1, 0xa0, 0x01, 0x01, 0x93]],
    ['a wrong length', [0xf0, 0xb1, 0x01, 0xa2]],
    ['a wrong checksum', [0xf0, 0xb1, 0x01, 0x0c, 0x00]],
    ['a frame from the bike', [0xf0, 0xd2, 0x01, 0x0c, 0xcf]],
  ])('returns null for %s', (_, bytes) => {
    expect(CommandDecoder.decode(Uint8Array.from(bytes))).toBeNull();
  });
});
