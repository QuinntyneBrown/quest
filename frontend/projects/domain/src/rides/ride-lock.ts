/** As much of the Web Locks API as the ride lock uses. */
interface Locks {
  request(
    name: string,
    options: { ifAvailable?: boolean },
    callback: (lock: unknown) => Promise<unknown> | unknown,
  ): Promise<unknown>;
}

const browserLocks = () => (globalThis.navigator as { locks?: Locks } | undefined)?.locks;
const lockName = (rideId: string) => 'quest-ride-' + rideId;

/**
 * Says which rides are being ridden right now, in this tab or another, so that a ride under
 * way is never taken for one that was cut short. A ride holds a lock for as long as it is
 * ridden; the browser releases it when the page reloads or closes, which is exactly when the
 * ride is cut short. In a browser without Web Locks no ride is held, and none is live.
 */
export class RideLock {
  constructor(private readonly locks: () => Locks | undefined = browserLocks) {}

  /** Holds the ride's lock until the function it returns is called. */
  hold(rideId: string): () => void {
    let release: () => void = () => undefined;
    const held = new Promise<void>((resolve) => (release = resolve));
    // The lock is kept for as long as the promise is pending.
    this.locks()
      ?.request(lockName(rideId), {}, () => held)
      .catch(() => undefined);
    return release;
  }

  /** Whether the ride is being ridden right now, here or in another tab. */
  async isLive(rideId: string): Promise<boolean> {
    const locks = this.locks();
    if (!locks) return false;
    let live = false;
    // With `ifAvailable` the callback gets null when someone else holds the lock.
    await locks.request(lockName(rideId), { ifAvailable: true }, (lock) => {
      live = lock === null;
    });
    return live;
  }
}
