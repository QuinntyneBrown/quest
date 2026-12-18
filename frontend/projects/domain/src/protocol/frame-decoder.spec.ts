import { FrameDecoder } from './frame-decoder';

const view = (hex: string) =>
  new DataView(Uint8Array.from(hex.split(' ').map((b) => parseInt(b, 16))).buffer);

// The examples are those of docs/protocol/echelon-ble-frames.md.
describe('FrameDecoder', () => {
  it('decodes a D1 workout data frame', () => {
    expect(FrameDecoder.decode(view('F0 D1 09 00 05 00 00 00 00 00 50 00 1F'))).toEqual({
      kind: 'workout',
      elapsedSeconds: 5,
      revolutions: 0,
      cadence: 80,
    });
  });

  it('reads the D1 fields big-endian', () => {
    expect(FrameDecoder.decode(view('F0 D1 09 13 50 00 00 08 F5 01 02 00 2D'))).toEqual({
      kind: 'workout',
      elapsedSeconds: 4944,
      revolutions: 2293,
      cadence: 258,
    });
  });

  it('decodes a D2 resistance frame', () => {
    expect(FrameDecoder.decode(view('F0 D2 01 0C CF'))).toEqual({
      kind: 'resistance',
      resistance: 12,
    });
  });

  it('decodes the A3 resistance range reply, highest level first', () => {
    expect(FrameDecoder.decode(view('F0 A3 02 20 01 B6'))).toEqual({
      kind: 'range',
      min: 1,
      max: 32,
    });
  });

  it('decodes a frame that starts part-way into its buffer', () => {
    const bytes = Uint8Array.from([0xff, 0xff, 0xf0, 0xd2, 0x01, 0x0c, 0xcf]);
    expect(FrameDecoder.decode(new DataView(bytes.buffer, 2))).toEqual({
      kind: 'resistance',
      resistance: 12,
    });
  });

  it.each([
    ['a bad marker', 'F1 D2 01 0C D0'],
    ['a frame under 4 bytes', 'F0 D2 01'],
    ['an empty frame', ''],
    ['a D1 that is too short', 'F0 D1 09 00 05 00 00 00 00 00 50 1F'],
    ['a D1 that is too long', 'F0 D1 09 00 05 00 00 00 00 00 50 00 00 1F'],
    ['a D2 that is too long', 'F0 D2 01 0C 00 CF'],
    ['an A3 without its payload', 'F0 A3 00 93'],
    ['the D0 frame', 'F0 D0 01 01 C2'],
    ['an unknown type', 'F0 EE 01 01 E0'],
  ])('returns null for %s', (_, hex) => {
    expect(FrameDecoder.decode(hex ? view(hex) : new DataView(new ArrayBuffer(0)))).toBeNull();
  });
});
