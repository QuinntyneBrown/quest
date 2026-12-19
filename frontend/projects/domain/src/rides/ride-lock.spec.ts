import { RideLock } from './ride-lock';

/** Web Locks, as far as the ride lock uses it: one holder per name. */
function fakeLocks() {
  const held = new Set<string>();
  return {
    held,
    async request(
      name: string,
      options: { ifAvailable?: boolean },
      callback: (lock: unknown) => Promise<unknown> | unknown,
    ) {
      if (held.has(name)) {
        if (options.ifAvailable) return callback(null);
        throw new Error('The fake does not queue');
      }
      held.add(name);
      try {
        return await callback({ name });
      } finally {
        held.delete(name);
      }
    },
  };
}

describe('RideLock', () => {
  const settle = async () => {
    for (let turn = 0; turn < 10; turn++) await Promise.resolve();
  };

  it('finds a ride live while it is held, and not once it is released', async () => {
    const locks = fakeLocks();
    const lock = new RideLock(() => locks);
    expect(await lock.isLive('r1')).toBe(false);
    const release = lock.hold('r1');
    await settle();
    expect(await lock.isLive('r1')).toBe(true);
    expect(await lock.isLive('r2')).toBe(false);
    release();
    await settle();
    expect(await lock.isLive('r1')).toBe(false);
  });

  it('does not keep the lock it took to look', async () => {
    const locks = fakeLocks();
    const lock = new RideLock(() => locks);
    await lock.isLive('r1');
    expect(locks.held.size).toBe(0);
  });

  it('holds nothing, and finds nothing live, in a browser without Web Locks', async () => {
    const lock = new RideLock(() => undefined);
    const release = lock.hold('r1');
    expect(await lock.isLive('r1')).toBe(false);
    expect(() => release()).not.toThrow();
  });
});
