import type { BluetoothSupport } from '@quest/api';

/** Reads Web Bluetooth from the browser: Chrome and Edge have it; Firefox and Safari do not. */
export class NavigatorBluetoothSupport implements BluetoothSupport {
  available(): boolean {
    const bluetooth = (globalThis.navigator as { bluetooth?: { requestDevice?: unknown } })
      ?.bluetooth;
    return typeof bluetooth?.requestDevice === 'function';
  }
}
