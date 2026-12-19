import { FakeClock } from '../clock/fake-clock';
import { RECONNECT_WINDOW_MS, ReconnectPolicy } from './reconnect-policy';

describe('ReconnectPolicy', () => {
  let clock: FakeClock;
  let attempts: number[];
  let succeedAt: number;
  let outcome: string[];
  let policy: ReconnectPolicy;

  const settle = async () => {
    for (let tick = 0; tick < 20; tick++) await Promise.resolve();
  };
  /** Lets this many seconds pass, one at a time, with each attempt settling as it is made. */
  const pass = async (seconds: number) => {
    for (let second = 0; second < seconds; second++) {
      clock.advance(1000);
      await settle();
    }
  };

  beforeEach(() => {
    clock = new FakeClock(5000);
    attempts = [];
    succeedAt = Infinity;
    outcome = [];
    policy = new ReconnectPolicy(clock, async () => {
      attempts.push((clock.now() - 5000) / 1000);
      if (clock.now() - 5000 < succeedAt * 1000) throw new Error('the bike is not there');
    });
  });
  const start = () =>
    policy.start().then(
      () => outcome.push('reconnected'),
      () => outcome.push('gave up'),
    );

  it('tries after 1, 2 and 4 seconds, then every 5', async () => {
    void start();
    await pass(30);
    expect(attempts).toEqual([1, 3, 7, 12, 17, 22, 27]);
  });

  it('says when the window closes', async () => {
    expect(policy.deadline()).toBeNull();
    void start();
    expect(RECONNECT_WINDOW_MS).toBe(60_000);
    expect(policy.deadline()).toBe(65_000);
  });

  it('stops trying once an attempt succeeds', async () => {
    succeedAt = 10;
    void start();
    await pass(30);
    expect(attempts).toEqual([1, 3, 7, 12]);
    expect(outcome).toEqual(['reconnected']);
    expect(policy.deadline()).toBeNull();
    expect(clock.pending).toBe(0);
  });

  it('gives up when 60 seconds have passed without the bike', async () => {
    void start();
    await pass(59);
    expect(outcome).toEqual([]);
    await pass(1);
    expect(outcome).toEqual(['gave up']);
    expect(attempts.at(-1)).toBe(57);
    await pass(30);
    expect(attempts).toHaveLength(13);
    expect(policy.deadline()).toBeNull();
    expect(clock.pending).toBe(0);
  });

  it('stops trying, and settles nothing more, when it is stopped', async () => {
    void start();
    await pass(4);
    policy.stop();
    await pass(120);
    expect(attempts).toEqual([1, 3]);
    expect(outcome).toEqual([]);
    expect(clock.pending).toBe(0);
  });

  it('starts a fresh window when it is started again', async () => {
    void start();
    await pass(60);
    void start();
    await pass(8);
    expect(attempts.slice(-3)).toEqual([61, 63, 67]);
    expect(policy.deadline()).toBe(125_000);
  });

  it('does not try again while an attempt is still being made', async () => {
    let finish: () => void = () => undefined;
    let made = 0;
    policy = new ReconnectPolicy(clock, () => {
      made++;
      return new Promise<void>((resolve) => (finish = resolve));
    });
    void start();
    await pass(20);
    expect(made).toBe(1);
    finish();
    await settle();
    expect(outcome).toEqual(['reconnected']);
  });
});
