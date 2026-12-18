import { NavigatorBluetoothSupport } from './navigator-bluetooth-support';

describe('NavigatorBluetoothSupport', () => {
  const withBluetooth = (bluetooth: unknown) =>
    vi.stubGlobal('navigator', bluetooth === undefined ? {} : { bluetooth });
  afterEach(() => vi.unstubAllGlobals());

  it('is available when the browser has Web Bluetooth and its picker', () => {
    withBluetooth({ requestDevice: () => Promise.reject(new Error('not called')) });
    expect(new NavigatorBluetoothSupport().available()).toBe(true);
  });

  it.each([
    ['no navigator.bluetooth', undefined],
    ['no requestDevice', {}],
    ['a requestDevice that is not a function', { requestDevice: true }],
  ])('is not available with %s', (_, bluetooth) => {
    withBluetooth(bluetooth);
    expect(new NavigatorBluetoothSupport().available()).toBe(false);
  });
});
