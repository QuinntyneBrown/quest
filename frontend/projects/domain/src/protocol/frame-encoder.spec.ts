import { FrameEncoder } from './frame-encoder';

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');

// The bytes are those of docs/protocol/echelon-ble-frames.md, checksum included.
describe('FrameEncoder', () => {
  it('encodes the A0 keepalive', () => {
    expect(hex(FrameEncoder.keepalive())).toBe('F0 A0 01 01 92');
  });

  it('encodes the A1 device info request', () => {
    expect(hex(FrameEncoder.deviceInfoRequest())).toBe('F0 A1 00 91');
  });

  it('encodes the A3 resistance range request', () => {
    expect(hex(FrameEncoder.rangeRequest())).toBe('F0 A3 00 93');
  });

  it('encodes the B0 start data stream', () => {
    expect(hex(FrameEncoder.startStream())).toBe('F0 B0 01 01 A2');
  });

  it.each([
    [12, 'F0 B1 01 0C AE'],
    [32, 'F0 B1 01 20 C2'],
    [100, 'F0 B1 01 64 06'],
  ])('encodes B1 set resistance for target resistance %i', (level, bytes) => {
    expect(hex(FrameEncoder.setResistance(level))).toBe(bytes);
  });

  it.each([-1, 256, 1.5, Number.NaN])('refuses a target resistance of %s', (level) => {
    expect(() => FrameEncoder.setResistance(level)).toThrow(RangeError);
  });
});
