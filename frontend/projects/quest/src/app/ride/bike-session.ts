import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { BIKE_LINK } from '@quest/api';

/**
 * Owns the bike link for as long as the rider is in the ride flow. When the rider leaves the
 * flow, or closes Quest, it disconnects: the keepalive stops and every Bluetooth listener is
 * removed. It is provided by the ride flow's component, so it goes when that component does.
 */
@Injectable()
export class BikeSession {
  private readonly link = inject(BIKE_LINK);

  constructor() {
    const closing = new AbortController();
    // `pagehide` is the last event a page can count on when a tab closes or the app is left.
    inject(DOCUMENT).defaultView?.addEventListener('pagehide', () => this.end(), {
      signal: closing.signal,
    });
    inject(DestroyRef).onDestroy(() => {
      closing.abort();
      this.end();
    });
  }

  private end(): void {
    this.link.disconnect().catch(() => undefined);
  }
}
