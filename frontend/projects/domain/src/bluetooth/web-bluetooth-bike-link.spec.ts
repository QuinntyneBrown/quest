import { BikeLinkError } from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { BikeFrameEncoder } from '../protocol/bike-side';
import { WebBluetoothBikeLink } from './web-bluetooth-bike-link';

const SERVICE = '0bf669f1-45f2-11e7-9598-0800200c9a66';
const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');

/** A bike behind `navigator.bluetooth`, as far as the link uses it. */
function fakeBluetooth() {
  const writes: string[] = [];
  const notify = Object.assign(new EventTarget(), {
    value: new DataView(new ArrayBuffer(0)),
    started: 0,
    stopped: 0,
    async startNotifications() {
      notify.started++;
    },
    async stopNotifications() {
      notify.stopped++;
    },
  });
  const bike = {
    name: 'ECH-SPORT-4B21' as string | undefined,
    picker: 'offer' as 'offer' | 'cancel' | 'error',
    reachable: true,
    answersRange: true,
    requests: [] as unknown[],
    writes,
    notify,
    push(bytes: Uint8Array<ArrayBuffer>) {
      notify.value = new DataView(bytes.buffer);
      notify.dispatchEvent(new Event('characteristicvaluechanged'));
    },
    drop() {
      bike.reachable = false;
      gatt.connected = false;
      device.dispatchEvent(new Event('gattserverdisconnected'));
    },
  };
  const write = Object.assign(new EventTarget(), {
    async writeValueWithResponse(data: Uint8Array) {
      if (!gatt.connected) throw new DOMException('Disconnected', 'NetworkError');
      writes.push(hex(data));
      if (data[1] === 0xa3 && bike.answersRange)
        bike.push(BikeFrameEncoder.range({ min: 1, max: 32 }));
    },
  });
  const gatt = {
    connected: false,
    async connect() {
      if (!bike.reachable) throw new DOMException('Out of range', 'NetworkError');
      gatt.connected = true;
      return gatt;
    },
    disconnect() {
      gatt.connected = false;
    },
    async getPrimaryService() {
      return {
        getCharacteristic: async (uuid: string) => (uuid.startsWith('0bf669f2') ? write : notify),
      };
    },
  };
  const device = Object.assign(new EventTarget(), { gatt });
  Object.defineProperty(device, 'name', { get: () => bike.name });
  const bluetooth = {
    async requestDevice(options: unknown) {
      bike.requests.push(options);
      if (bike.picker === 'cancel') throw new DOMException('Cancelled', 'NotFoundError');
      if (bike.picker === 'error') throw new DOMException('Blocked', 'SecurityError');
      return device;
    },
  };
  return { bike, bluetooth, gatt };
}

describe('WebBluetoothBikeLink', () => {
  let clock: FakeClock;
  let fake: ReturnType<typeof fakeBluetooth>;
  let link: WebBluetoothBikeLink;

  /** Lets promises settle and time pass until the work is done, without sleeping. */
  async function run<T>(work: Promise<T>): Promise<T> {
    let done = false;
    work.then(
      () => (done = true),
      () => (done = true),
    );
    for (let turn = 0; !done && turn < 900; turn++) {
      for (let tick = 0; tick < 10; tick++) await Promise.resolve();
      if (!done) clock.advance(100);
    }
    return work;
  }
  const code = (work: Promise<unknown>) =>
    run(work).then(
      () => null,
      (error: unknown) => (error instanceof BikeLinkError ? error.code : error),
    );

  const KEEPALIVE = 'F0 A0 01 01 92';
  /** What was written, apart from keepalives, which come with the passing of time. */
  const sent = () => fake.bike.writes.filter((frame) => frame !== KEEPALIVE);
  const keepalives = () => fake.bike.writes.filter((frame) => frame === KEEPALIVE).length;
  const settle = async () => {
    for (let tick = 0; tick < 20; tick++) await Promise.resolve();
  };

  beforeEach(() => {
    clock = new FakeClock();
    fake = fakeBluetooth();
    link = new WebBluetoothBikeLink(clock, () => fake.bluetooth);
  });

  it('starts disconnected, with nothing known about a bike', () => {
    expect(link.ble()).toBe('disconnected');
    expect(link.bikeName()).toBeNull();
    expect(link.range()).toBeNull();
    expect(link.resistance()).toBeNull();
    expect(link.cadence()).toBe(0);
  });

  it('asks the picker for Echelon bikes only', async () => {
    await run(link.connect());
    expect(fake.bike.requests).toEqual([
      { filters: [{ services: [SERVICE] }, { namePrefix: 'ECH' }], optionalServices: [SERVICE] },
    ]);
  });

  it('connects: the start-up exchange in order, then connected with the range and the name', async () => {
    await run(link.connect());
    expect(fake.bike.notify.started).toBe(1);
    expect(fake.bike.writes).toEqual(['F0 A1 00 91', 'F0 A3 00 93', 'F0 B0 01 01 A2']);
    expect(link.ble()).toBe('connected');
    expect(link.range()).toEqual({ min: 1, max: 32 });
    expect(link.bikeName()).toBe('ECH-SPORT-4B21');
  });

  it('leaves at least 300 ms between the start-up writes', async () => {
    const connecting = link.connect();
    for (let tick = 0; tick < 20; tick++) await Promise.resolve();
    expect(fake.bike.writes).toEqual(['F0 A1 00 91']);
    expect(link.ble()).toBe('connecting');
    clock.advance(299);
    for (let tick = 0; tick < 20; tick++) await Promise.resolve();
    expect(fake.bike.writes).toHaveLength(1);
    clock.advance(1);
    for (let tick = 0; tick < 20; tick++) await Promise.resolve();
    expect(fake.bike.writes).toHaveLength(2);
    await run(connecting);
  });

  it('shows the name of the bike being connected as soon as it is picked', async () => {
    const connecting = link.connect();
    for (let tick = 0; tick < 20; tick++) await Promise.resolve();
    expect(link.ble()).toBe('connecting');
    expect(link.bikeName()).toBe('ECH-SPORT-4B21');
    await run(connecting);
  });

  it('calls a bike without a name "Bike"', async () => {
    fake.bike.name = undefined;
    await run(link.connect());
    expect(link.bikeName()).toBe('Bike');
  });

  it('takes the range as 1 to 32 when the bike does not answer the range request', async () => {
    fake.bike.answersRange = false;
    await run(link.connect());
    expect(link.ble()).toBe('connected');
    expect(link.range()).toEqual({ min: 1, max: 32 });
    expect(clock.now()).toBeGreaterThanOrEqual(2000);
  });

  it('refuses with cancelled, and stays disconnected, when the picker is closed', async () => {
    fake.bike.picker = 'cancel';
    expect(await code(link.connect())).toBe('cancelled');
    expect(link.ble()).toBe('disconnected');
    expect(link.bikeName()).toBeNull();
    expect(fake.bike.writes).toEqual([]);
  });

  it.each([
    ['the picker fails', () => (fake.bike.picker = 'error')],
    ['the bike is out of range', () => (fake.bike.reachable = false)],
  ])('refuses with failed when %s, and releases everything', async (_, arrange) => {
    arrange();
    expect(await code(link.connect())).toBe('failed');
    expect(link.ble()).toBe('disconnected');
    expect(link.bikeName()).toBeNull();
    expect(clock.pending).toBe(0);
  });

  it('refuses with unsupported in a browser without Web Bluetooth', async () => {
    link = new WebBluetoothBikeLink(clock, () => undefined);
    expect(await code(link.connect())).toBe('unsupported');
    expect(link.ble()).toBe('disconnected');
  });

  it('reports the resistance and the cadence the bike notifies', async () => {
    await run(link.connect());
    fake.bike.push(BikeFrameEncoder.resistance(12));
    fake.bike.push(BikeFrameEncoder.workout({ elapsedSeconds: 5, revolutions: 7, cadence: 80 }));
    expect(link.resistance()).toBe(12);
    expect(link.cadence()).toBe(80);
  });

  it('ignores a frame it does not know', async () => {
    await run(link.connect());
    fake.bike.push(Uint8Array.of(0xf0, 0xd0, 0x01, 0x01, 0xc2));
    expect(link.resistance()).toBeNull();
    expect(link.cadence()).toBe(0);
  });

  it('writes the target resistance, kept within the range of the bike', async () => {
    await run(link.connect());
    await run(link.setTargetResistance(12));
    await run(link.setTargetResistance(40));
    await run(link.setTargetResistance(0));
    expect(sent().slice(3)).toEqual(['F0 B1 01 0C AE', 'F0 B1 01 20 C2', 'F0 B1 01 01 A3']);
  });

  it('sends writes one at a time, in the order they were asked for', async () => {
    await run(link.connect());
    await run(Promise.all([10, 11, 12, 13].map((level) => link.setTargetResistance(level))));
    expect(sent().slice(3)).toEqual([
      'F0 B1 01 0A AC',
      'F0 B1 01 0B AD',
      'F0 B1 01 0C AE',
      'F0 B1 01 0D AF',
    ]);
  });

  it('refuses a target resistance while no bike is connected', async () => {
    expect(await code(link.setTargetResistance(12))).toBe('lost');
  });

  it('goes to reconnecting when the bike drops', async () => {
    await run(link.connect());
    fake.bike.push(BikeFrameEncoder.workout({ elapsedSeconds: 1, revolutions: 1, cadence: 80 }));
    fake.bike.drop();
    expect(link.ble()).toBe('reconnecting');
    expect(link.cadence()).toBe(0);
    expect(await code(link.setTargetResistance(12))).toBe('lost');
  });

  it('says when it will stop trying to reach a bike that dropped', async () => {
    await run(link.connect());
    expect(link.reconnectDeadline()).toBeNull();
    const dropped = clock.now();
    fake.bike.drop();
    expect(link.reconnectDeadline()).toBe(dropped + 60_000);
  });

  it('reconnects on its own to the same bike, without the picker', async () => {
    // L2-003 AC1, AC2
    await run(link.connect());
    fake.bike.drop();
    expect(link.ble()).toBe('reconnecting');
    clock.advance(5000);
    await settle();
    expect(link.ble()).toBe('reconnecting');
    fake.bike.reachable = true;
    for (let second = 0; second < 5 && link.ble() !== 'connected'; second++) {
      for (let step = 0; step < 10; step++) {
        clock.advance(100);
        await settle();
      }
    }
    expect(link.ble()).toBe('connected');
    expect(link.bikeName()).toBe('ECH-SPORT-4B21');
    expect(link.reconnectDeadline()).toBeNull();
    expect(fake.bike.requests).toHaveLength(1);
    expect(sent().slice(3)).toEqual(['F0 A1 00 91', 'F0 A3 00 93', 'F0 B0 01 01 A2']);
  });

  it('gives up after 60 seconds: disconnected, and the bike forgotten', async () => {
    // L2-003 AC3
    await run(link.connect());
    fake.bike.drop();
    for (let second = 0; second < 59; second++) {
      clock.advance(1000);
      await settle();
    }
    expect(link.ble()).toBe('reconnecting');
    clock.advance(1000);
    await settle();
    expect(link.ble()).toBe('disconnected');
    expect(link.bikeName()).toBeNull();
    expect(link.reconnectDeadline()).toBeNull();
    expect(clock.pending).toBe(0);
    expect(await code(link.reconnect())).toBe('lost');
  });

  it('can be connected again through the picker after giving up', async () => {
    await run(link.connect());
    fake.bike.drop();
    clock.advance(60_000);
    await settle();
    fake.bike.reachable = true;
    await run(link.connect());
    expect(link.ble()).toBe('connected');
    expect(fake.bike.requests).toHaveLength(2);
  });

  it('reconnect() joins the window that is already open', async () => {
    await run(link.connect());
    fake.bike.drop();
    const deadline = link.reconnectDeadline();
    const reconnecting = link.reconnect();
    expect(link.reconnectDeadline()).toBe(deadline);
    fake.bike.reachable = true;
    await run(reconnecting);
    expect(link.ble()).toBe('connected');
  });

  it('stops trying when it is disconnected', async () => {
    await run(link.connect());
    fake.bike.drop();
    await run(link.disconnect());
    fake.bike.reachable = true;
    clock.advance(60_000);
    await settle();
    expect(link.ble()).toBe('disconnected');
    expect(clock.pending).toBe(0);
  });

  it('disconnects: listeners, timers and the link are released', async () => {
    await run(link.connect());
    await run(link.disconnect());
    expect(link.ble()).toBe('disconnected');
    expect(link.bikeName()).toBeNull();
    expect(link.range()).toBeNull();
    expect(fake.bike.notify.stopped).toBe(1);
    expect(fake.gatt.connected).toBe(false);
    expect(clock.pending).toBe(0);
    fake.bike.push(BikeFrameEncoder.resistance(12));
    fake.bike.drop();
    expect(link.resistance()).toBeNull();
    expect(link.ble()).toBe('disconnected');
  });

  it('writes one keepalive for each second it is connected', async () => {
    await run(link.connect());
    const before = keepalives();
    clock.advance(3000);
    await settle();
    expect(keepalives() - before).toBe(3);
  });

  it('writes no keepalive before it is connected', async () => {
    fake.bike.answersRange = false;
    const connecting = link.connect();
    await settle();
    clock.advance(300);
    await settle();
    clock.advance(300);
    await settle();
    clock.advance(1500);
    await settle();
    expect(link.ble()).toBe('connecting');
    expect(keepalives()).toBe(0);
    await run(connecting);
  });

  it('stops the keepalive when the bike drops, and starts it again on reconnect', async () => {
    await run(link.connect());
    fake.bike.drop();
    const dropped = keepalives();
    clock.advance(5000);
    await settle();
    expect(keepalives()).toBe(dropped);
    fake.bike.reachable = true;
    await run(link.reconnect());
    const reconnected = keepalives();
    clock.advance(2000);
    await settle();
    expect(keepalives() - reconnected).toBe(2);
  });

  it('stops the keepalive on disconnect', async () => {
    await run(link.connect());
    await run(link.disconnect());
    const stopped = keepalives();
    clock.advance(5000);
    await settle();
    expect(keepalives()).toBe(stopped);
  });

  it('does not open a second link while connected', async () => {
    await run(link.connect());
    await run(link.connect());
    expect(fake.bike.requests).toHaveLength(1);
  });
});
