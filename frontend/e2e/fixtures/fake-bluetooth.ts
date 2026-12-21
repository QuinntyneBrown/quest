import type { Page } from '@playwright/test';
declare global {
  interface Window {
    fakeBike: ReturnType<typeof installBike>;
    reportBluetooth: (call: string) => Promise<void>;
  }
}
export class FakeBluetooth {
  constructor(private readonly page: Page) {}
  async install(report: (call: string) => void) {
    await this.page.exposeFunction('reportBluetooth', report);
    await this.page.addInitScript(installBike);
  }
  /** Makes the browser one without Web Bluetooth: `navigator.bluetooth` does not exist. */
  async remove() {
    await this.page.addInitScript(() => {
      delete (Navigator.prototype as { bluetooth?: unknown }).bluetooth;
      delete (navigator as { bluetooth?: unknown }).bluetooth;
    });
  }
  /** The next picker offers the bike, under this name, and the rider picks it. */
  offer(name = 'Echelon') {
    return this.page.evaluate((name) => {
      window.fakeBike.picker = 'offer';
      window.fakeBike.name = name;
    }, name);
  }
  async offerByName(name: string) {
    await this.offer(name);
    await this.page.evaluate(() => {
      window.fakeBike.advertisesControl = false;
    });
  }
  /** The resistance range the bike reports when asked; 1 to 32 unless a spec says otherwise. */
  reportsRange(min: number, max: number) {
    return this.page.evaluate(
      ({ min, max }) => {
        window.fakeBike.range = { min, max };
      },
      { min, max },
    );
  }
  /** The levels of the `B1` set-resistance frames written, in order. */
  async targets() {
    return (await this.writes()).filter((frame) => frame[1] === 0xb1).map((frame) => frame[3]);
  }
  /** The bike is switched off or too far away: it can be picked but not connected. */
  outOfRange() {
    return this.page.evaluate(() => {
      window.fakeBike.available = false;
    });
  }
  cancelPicker() {
    return this.page.evaluate(() => {
      window.fakeBike.picker = 'cancel';
    });
  }
  disconnect() {
    return this.page.evaluate(() => window.fakeBike.drop());
  }
  reconnect() {
    return this.page.evaluate(() => {
      window.fakeBike.available = true;
    });
  }
  writes() {
    return this.page.evaluate(() => window.fakeBike.writes);
  }
  /** How many `A0` keepalive frames have been written. */
  async keepalives() {
    return (await this.writes()).filter((frame) => frame[1] === 0xa0).length;
  }
  /**
   * What the app still holds of the bike: its listeners for notifications and for the bike
   * dropping, whether it is subscribed, and whether GATT is connected.
   */
  held() {
    return this.page.evaluate(() => window.fakeBike.held());
  }
  d2(level: number) {
    return this.send(0xd2, [level]);
  }
  d1(cadence: number, seconds = 0, revolutions = 0) {
    const payload = new DataView(new ArrayBuffer(9));
    payload.setUint16(0, seconds);
    payload.setUint32(2, revolutions);
    payload.setUint16(6, cadence);
    return this.send(0xd1, [...new Uint8Array(payload.buffer)]);
  }
  private send(type: number, payload: number[]) {
    const bytes = [0xf0, type, payload.length, ...payload];
    bytes.push(bytes.reduce((sum, n) => sum + n, 0) & 255);
    return this.page.evaluate((data) => window.fakeBike.push(data), bytes);
  }
}
function installBike() {
  const fake = createBike();
  function createBike() {
    async function unexpected(call: string): Promise<never> {
      await window.reportBluetooth(call);
      throw new Error(call);
    }
    let subscribed = false;
    const writes: number[][] = [];
    /** An event target that counts its listeners, those removed by an abort signal included. */
    class Counted extends EventTarget {
      listeners = 0;
      override addEventListener(
        type: string,
        callback: EventListenerOrEventListenerObject | null,
        options?: AddEventListenerOptions | boolean,
      ) {
        super.addEventListener(type, callback, options);
        this.listeners++;
        const signal = typeof options === 'object' ? options.signal : undefined;
        signal?.addEventListener('abort', () => this.listeners--, { once: true });
      }
      override removeEventListener(
        type: string,
        callback: EventListenerOrEventListenerObject | null,
        options?: EventListenerOptions | boolean,
      ) {
        super.removeEventListener(type, callback, options);
        this.listeners--;
      }
    }
    class Characteristic extends Counted {
      value = new DataView(new ArrayBuffer(0));
      constructor(
        readonly uuid: string,
        readonly notify: boolean,
      ) {
        super();
      }
      async writeValueWithResponse(data: BufferSource) {
        if (this.notify || !gatt.connected) return unexpected('writeValueWithResponse');
        const bytes = ArrayBuffer.isView(data)
          ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
          : new Uint8Array(data);
        writes.push([...bytes]);
        // A bike answers the resistance range request: highest level first.
        if (bytes[1] === 0xa3) {
          const reply = [0xf0, 0xa3, 0x02, bike.range.max, bike.range.min];
          bike.push([...reply, reply.reduce((sum, byte) => sum + byte, 0) & 255]);
        }
      }
      async startNotifications() {
        if (!this.notify || !gatt.connected) return unexpected('startNotifications');
        subscribed = true;
        return this;
      }
      async stopNotifications() {
        subscribed = false;
        return this;
      }
    }
    const suffix = '-45f2-11e7-9598-0800200c9a66';
    const write = new Characteristic('0bf669f2' + suffix, false);
    const notify = new Characteristic('0bf669f4' + suffix, true);
    const service = {
      uuid: '0bf669f1' + suffix,
      async getCharacteristic(uuid: string) {
        const found = [write, notify].find((item) => item.uuid === uuid);
        if (!gatt.connected || !found) return unexpected('getCharacteristic ' + uuid);
        return found;
      },
    };
    const gatt = {
      connected: false,
      async connect() {
        if (!bike.available) throw new DOMException('Out of range', 'NetworkError');
        this.connected = true;
        return this;
      },
      disconnect() {
        if (!this.connected) return;
        this.connected = subscribed = false;
        device.dispatchEvent(new Event('gattserverdisconnected'));
      },
      async getPrimaryService(uuid: string) {
        if (!this.connected || uuid !== service.uuid)
          return unexpected('getPrimaryService ' + uuid);
        return service;
      },
    };
    const device = Object.assign(new Counted(), { id: 'quest-bike', name: 'Echelon', gatt });
    const bike = {
      picker: '',
      range: { min: 1, max: 32 },
      get name() {
        return device.name;
      },
      set name(value: string) {
        device.name = value;
      },
      available: true,
      writes,
      advertisesControl: true,
      async requestDevice(options?: {
        filters: { namePrefix?: string; services?: string[] }[];
        optionalServices?: string[];
      }) {
        const choice = this.picker;
        this.picker = '';
        if (choice === 'cancel') throw new DOMException('Cancelled', 'NotFoundError');
        if (choice !== 'offer') return unexpected('navigator.bluetooth.requestDevice');
        if (!this.advertisesControl) {
          if (
            !options?.filters.some(
              (filter) =>
                filter.namePrefix && this.name.startsWith(filter.namePrefix) && !filter.services,
            )
          )
            throw new DOMException('No matching bikes', 'NotFoundError');
          if (!options.optionalServices?.includes(service.uuid))
            throw new DOMException('Service unavailable', 'SecurityError');
        }
        return device;
      },
      held() {
        return {
          listeners: notify.listeners + device.listeners,
          subscribed,
          connected: gatt.connected,
        };
      },
      drop() {
        this.available = false;
        gatt.disconnect();
      },
      push(data: number[]) {
        if (!subscribed || !gatt.connected) return;
        notify.value = new DataView(Uint8Array.from(data).buffer);
        notify.dispatchEvent(new Event('characteristicvaluechanged'));
      },
    };
    return bike;
  }
  Object.defineProperty(navigator, 'bluetooth', { value: fake });
  Object.assign(window, { fakeBike: fake });
  return fake;
}
