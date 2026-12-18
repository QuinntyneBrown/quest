import { FakeClock } from '../clock/fake-clock';
import { KeepaliveTimer } from './keepalive-timer';

describe('KeepaliveTimer', () => {
  let clock: FakeClock;
  let writes: number;
  let timer: KeepaliveTimer;
  beforeEach(() => {
    clock = new FakeClock();
    writes = 0;
    timer = new KeepaliveTimer(clock, () => writes++);
  });

  it('writes nothing until it is started', () => {
    clock.advance(5000);
    expect(writes).toBe(0);
  });

  it('writes once per 1000 ms', () => {
    timer.start();
    clock.advance(999);
    expect(writes).toBe(0);
    clock.advance(1);
    expect(writes).toBe(1);
    clock.advance(3000);
    expect(writes).toBe(4);
  });

  it('writes nothing after stop()', () => {
    timer.start();
    clock.advance(2000);
    timer.stop();
    clock.advance(5000);
    expect(writes).toBe(2);
    expect(clock.pending).toBe(0);
  });

  it('keeps one beat when started twice, and can be started again after a stop', () => {
    timer.start();
    timer.start();
    clock.advance(1000);
    expect(writes).toBe(1);
    expect(clock.pending).toBe(1);
    timer.stop();
    timer.stop();
    timer.start();
    clock.advance(1000);
    expect(writes).toBe(2);
  });

  it('keeps beating when a write fails', () => {
    timer = new KeepaliveTimer(clock, () => {
      writes++;
      throw new Error('the bike is gone');
    });
    timer.start();
    expect(() => clock.advance(2000)).not.toThrow();
    expect(writes).toBe(2);
  });
});
