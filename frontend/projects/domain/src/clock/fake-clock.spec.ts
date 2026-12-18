import { FakeClock } from './fake-clock';

describe('FakeClock', () => {
  it('starts at the time it is given and moves only when advanced', () => {
    const clock = new FakeClock(5000);
    expect(clock.now()).toBe(5000);
    clock.advance(250);
    expect(clock.now()).toBe(5250);
  });

  it('calls every(ms, fn) once per interval that has passed', () => {
    const clock = new FakeClock();
    const seen: number[] = [];
    clock.every(1000, () => seen.push(clock.now()));
    clock.advance(999);
    expect(seen).toEqual([]);
    clock.advance(1);
    clock.advance(2500);
    expect(seen).toEqual([1000, 2000, 3000]);
  });

  it('runs timers of different intervals in time order', () => {
    const clock = new FakeClock();
    const seen: string[] = [];
    clock.every(300, () => seen.push('a' + clock.now()));
    clock.every(200, () => seen.push('b' + clock.now()));
    clock.advance(600);
    expect(seen).toEqual(['b200', 'a300', 'b400', 'a600', 'b600']);
  });

  it('stops calling a timer once it is cancelled, even from its own callback', () => {
    const clock = new FakeClock();
    let calls = 0;
    const cancel = clock.every(100, () => {
      calls++;
      if (calls === 2) cancel();
    });
    clock.advance(1000);
    expect(calls).toBe(2);
    expect(clock.pending).toBe(0);
  });
});
