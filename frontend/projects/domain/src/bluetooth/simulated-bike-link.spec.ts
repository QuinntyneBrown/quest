import { BikeLinkError } from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { SimulatedBikeLink } from './simulated-bike-link';

describe('SimulatedBikeLink', () => {
  let clock: FakeClock;
  let link: SimulatedBikeLink;
  beforeEach(() => {
    clock = new FakeClock();
    link = new SimulatedBikeLink(clock);
  });

  const refusal = async (attempt: Promise<void>) => {
    const error = await attempt.then(
      () => null,
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(BikeLinkError);
    return (error as BikeLinkError).code;
  };

  it('starts disconnected, with nothing known about a bike', () => {
    expect(link.ble()).toBe('disconnected');
    expect(link.bikeName()).toBeNull();
    expect(link.range()).toBeNull();
    expect(link.resistance()).toBeNull();
    expect(link.cadence()).toBe(0);
  });

  it('connects: ble is connected and the range is 1 to 32', async () => {
    await link.connect();
    expect(link.ble()).toBe('connected');
    expect(link.range()).toEqual({ min: 1, max: 32 });
    expect(link.bikeName()).toBe('Simulated bike');
    expect(link.resistance()).toBe(1);
  });

  it('runs the start-up exchange in order: A1, A3, then B0', async () => {
    await link.connect();
    expect(link.bike.received.map((command) => command.kind)).toEqual([
      'deviceInfoRequest',
      'rangeRequest',
      'startStream',
    ]);
  });

  it('reports the cadence the bike is pedalled at, once a second', async () => {
    await link.connect();
    expect(link.cadence()).toBe(0);
    clock.advance(1000);
    expect(link.cadence()).toBe(80);
    link.bike.cadence = 95;
    clock.advance(1000);
    expect(link.cadence()).toBe(95);
  });

  it('reports the resistance it was set to', async () => {
    await link.connect();
    await link.setTargetResistance(12);
    expect(link.resistance()).toBe(12);
  });

  it.each([
    [40, 32],
    [0, 1],
  ])('clamps a target resistance of %i to %i, as the bike does', async (level, reported) => {
    await link.connect();
    await link.setTargetResistance(level);
    expect(link.resistance()).toBe(reported);
  });

  it('refuses a target resistance while no bike is connected', async () => {
    expect(await refusal(link.setTargetResistance(12))).toBe('lost');
  });

  it('drops when told to: ble is reconnecting and the stream stops', async () => {
    await link.connect();
    clock.advance(1000);
    link.bike.drop();
    expect(link.ble()).toBe('reconnecting');
    expect(link.cadence()).toBe(0);
    expect(await refusal(link.setTargetResistance(12))).toBe('lost');
  });

  it('reconnects on its own once the bike is back', async () => {
    await link.connect();
    await link.setTargetResistance(20);
    link.bike.drop();
    expect(link.ble()).toBe('reconnecting');
    expect(link.reconnectDeadline()).toBe(clock.now() + 60_000);
    clock.advance(5000);
    await Promise.resolve();
    expect(link.ble()).toBe('reconnecting');
    link.bike.comeBack();
    clock.advance(5000);
    await Promise.resolve();
    await Promise.resolve();
    expect(link.ble()).toBe('connected');
    expect(link.resistance()).toBe(20);
    clock.advance(1000);
    expect(link.cadence()).toBe(80);
  });

  it('gives up after 60 seconds without the bike', async () => {
    await link.connect();
    link.bike.drop();
    for (let second = 0; second < 60; second++) {
      clock.advance(1000);
      await Promise.resolve();
      await Promise.resolve();
    }
    expect(link.ble()).toBe('disconnected');
    expect(link.bikeName()).toBeNull();
    expect(await refusal(link.reconnect())).toBe('lost');
    expect(clock.pending).toBe(0);
  });

  it('fails to connect while the bike is away', async () => {
    link.bike.drop();
    expect(await refusal(link.connect())).toBe('failed');
    expect(link.ble()).toBe('disconnected');
  });

  it('disconnects: everything is released and forgotten', async () => {
    await link.connect();
    clock.advance(1000);
    await link.disconnect();
    expect(link.ble()).toBe('disconnected');
    expect(link.bikeName()).toBeNull();
    expect(link.range()).toBeNull();
    expect(link.resistance()).toBeNull();
    expect(link.cadence()).toBe(0);
    expect(clock.pending).toBe(0);
    clock.advance(5000);
    expect(link.cadence()).toBe(0);
  });

  it('connecting twice keeps one stream and one keepalive', async () => {
    await link.connect();
    await link.connect();
    expect(clock.pending).toBe(2);
  });

  it('sends the bike one keepalive for each second it is connected', async () => {
    await link.connect();
    clock.advance(3000);
    const keepalives = () =>
      link.bike.received.filter((command) => command.kind === 'keepalive').length;
    expect(keepalives()).toBe(3);
    link.bike.drop();
    clock.advance(3000);
    expect(keepalives()).toBe(3);
  });
});
