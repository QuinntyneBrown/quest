import { InjectionToken } from '@angular/core';

/** Whether this browser can reach a bike at all. */
export interface BluetoothSupport {
  /** `true` when the browser has Web Bluetooth and its device picker. */
  available(): boolean;
}

export const BLUETOOTH_SUPPORT = new InjectionToken<BluetoothSupport>('BLUETOOTH_SUPPORT');
