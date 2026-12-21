import type { DestroyRef } from '@angular/core';

/** The browser releases a hidden tab's lock. A late grant belongs to this ride only. */
export function keepScreenAwake(doc: Document, life: DestroyRef): void {
  const wake = doc.defaultView?.navigator.wakeLock;
  if (!wake) return;
  let lock: WakeLockSentinel | undefined;
  let pending = false;
  const request = async (): Promise<void> => {
    if (pending || doc.hidden || (lock && !lock.released)) return;
    pending = true;
    try {
      lock = await wake.request('screen');
      if (life.destroyed) await lock.release();
    } catch {
      // Power saving or permissions may prevent the browser keeping the display on.
    } finally {
      pending = false;
    }
  };
  doc.addEventListener('visibilitychange', request);
  life.onDestroy(() => {
    doc.removeEventListener('visibilitychange', request);
    void lock?.release().catch(() => undefined);
  });
  void request();
}
