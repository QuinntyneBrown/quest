import { Injectable, inject } from '@angular/core';
import {
  type ClosedRide,
  type RideRecord,
  type RideSample,
  type RideStart,
  type RideStore,
  RideStoreError,
  type RideStoreErrorCode,
  type RideSummary,
} from '@quest/api';
import { QuestDb } from '../storage/quest-db';
import { summariseSamples } from './summarise-samples';

/**
 * The rides on the device: each ride in the `rides` store, its seconds in `samples`, keyed by
 * ride and second. A second is written in its own transaction as it is ridden, so a ride that is
 * cut short keeps everything up to that moment.
 */
@Injectable()
export class IndexedDbRideStore implements RideStore {
  private readonly db = inject(QuestDb);

  async open(start: RideStart): Promise<void> {
    const record: RideRecord = { ...start, status: 'open', summary: null };
    await this.db.run('rides', 'readwrite', (tx) => {
      tx.objectStore('rides').add(record);
    });
  }

  async append(rideId: string, sample: RideSample): Promise<void> {
    await this.onOpenRide(rideId, (tx) => {
      tx.objectStore('samples').put({ rideId, ...sample });
    });
  }

  async close(rideId: string, summary: RideSummary): Promise<RideRecord> {
    let closed: RideRecord | null = null;
    await this.onOpenRide(rideId, (tx, ride) => {
      closed = { ...ride, status: 'closed', summary };
      tx.objectStore('rides').put(closed);
    });
    if (!closed) throw new RideStoreError('not-found');
    return closed;
  }

  async recoverOpen(isLive?: (rideId: string) => Promise<boolean>): Promise<RideRecord[]> {
    const rides = await this.db.run<RideRecord[]>('rides', 'readonly', (tx) =>
      tx.objectStore('rides').getAll(),
    );
    const recovered: RideRecord[] = [];
    for (const ride of rides ?? []) {
      if (ride.status !== 'open' || (await isLive?.(ride.id))) continue;
      try {
        recovered.push(await this.close(ride.id, summariseSamples(await this.samples(ride.id))));
      } catch (error) {
        // Another tab closed it between the reading and the writing: it needs no recovery.
        if (!(error instanceof RideStoreError)) throw error;
      }
    }
    return recovered;
  }

  list(riderId: string): Promise<ClosedRide[]> {
    return this.closed('byRider', riderId);
  }

  listOnRoute(riderId: string, routeId: string): Promise<ClosedRide[]> {
    return this.closed('byRiderRoute', [riderId, routeId]);
  }

  /** The ended rides an index holds under a key, newest first. */
  private async closed(index: string, key: IDBValidKey): Promise<ClosedRide[]> {
    const rides = await this.db.run<RideRecord[]>('rides', 'readonly', (tx) =>
      tx.objectStore('rides').index(index).getAll(key),
    );
    return (rides ?? [])
      .filter((ride): ride is ClosedRide => ride.status === 'closed')
      .sort((a, b) => b.startedAt - a.startedAt);
  }

  async get(id: string): Promise<RideRecord | null> {
    const ride = await this.db.run<RideRecord | undefined>('rides', 'readonly', (tx) =>
      tx.objectStore('rides').get(id),
    );
    return ride ?? null;
  }

  async samples(id: string): Promise<RideSample[]> {
    const stored = await this.db.run<(RideSample & { rideId: string })[]>(
      'samples',
      'readonly',
      (tx) => tx.objectStore('samples').getAll(IDBKeyRange.bound([id, 0], [id, Infinity])),
    );
    // The key is the ride and the second, so they come back in the order they were ridden.
    return (stored ?? []).map((sample) => {
      const second: RideSample & { rideId?: string } = { ...sample };
      delete second.rideId;
      return second;
    });
  }

  /**
   * Runs `work` in one transaction with the ride, if the device has it and it is still open;
   * otherwise nothing is written and the store refuses with `not-found` or `closed`.
   */
  private async onOpenRide(
    rideId: string,
    work: (tx: IDBTransaction, ride: RideRecord) => void,
  ): Promise<void> {
    let refusal: RideStoreErrorCode | null = null;
    try {
      await this.db.run(['rides', 'samples'], 'readwrite', (tx) => {
        const found = tx.objectStore('rides').get(rideId);
        found.onsuccess = () => {
          const ride = found.result as RideRecord | undefined;
          if (ride?.status === 'open') return work(tx, ride);
          refusal = ride ? 'closed' : 'not-found';
          tx.abort();
        };
      });
    } catch (error) {
      if (refusal) throw new RideStoreError(refusal);
      throw error;
    }
  }
}
