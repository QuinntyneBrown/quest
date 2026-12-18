import { SystemClock } from './system-clock';

describe('SystemClock', () => {
  beforeEach(() => vi.useFakeTimers({ now: 1000 }));
  afterEach(() => vi.useRealTimers());

  it('reads the time and repeats until cancelled', () => {
    const clock = new SystemClock();
    let calls = 0;
    const cancel = clock.every(1000, () => calls++);
    vi.advanceTimersByTime(2000);
    expect(clock.now()).toBe(3000);
    expect(calls).toBe(2);
    cancel();
    vi.advanceTimersByTime(5000);
    expect(calls).toBe(2);
  });
});
