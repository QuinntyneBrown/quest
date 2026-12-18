import { Injectable, inject, signal } from '@angular/core';
import { CLOCK, type Rider, type RiderStore, RiderStoreError } from '@quest/api';
import { validateRiderName } from '../engine/validate-rider-name';
import { QuestDb } from '../storage/quest-db';

const CURRENT = 'currentRiderId';

/** The riders on the device, in the `riders` store; the current rider's ID is in `meta`. */
@Injectable()
export class IndexedDbRiderStore implements RiderStore {
  private readonly db = inject(QuestDb);
  private readonly clock = inject(CLOCK);
  private readonly currentRider = signal<Rider | null>(null);
  private restored: Promise<Rider | null> | null = null;

  readonly current = this.currentRider.asReadonly();

  restore(): Promise<Rider | null> {
    return (this.restored ??= this.readCurrent().catch((error: unknown) => {
      // A device that could not be read is read again on the next try.
      this.restored = null;
      throw error;
    }));
  }

  async list(): Promise<Rider[]> {
    const riders = await this.db.run<Rider[]>('riders', 'readonly', (tx) =>
      tx.objectStore('riders').getAll(),
    );
    return (riders ?? []).sort((a, b) => a.createdAt - b.createdAt || a.name.localeCompare(b.name));
  }

  async add(name: string): Promise<Rider> {
    const existing = (await this.list()).map((other) => other.name);
    const refusal = validateRiderName(name, existing);
    if (refusal) throw new RiderStoreError(refusal.code);
    const rider: Rider = {
      id: crypto.randomUUID(),
      name: name.trim(),
      lookId: null,
      sceneryId: null,
      createdAt: this.clock.now(),
    };
    await this.db.run(['riders', 'meta'], 'readwrite', (tx) => {
      tx.objectStore('riders').add(rider);
      tx.objectStore('meta').put({ key: CURRENT, value: rider.id });
    });
    return this.makeCurrent(rider);
  }

  async choose(id: string): Promise<Rider> {
    const rider = await this.get(id);
    if (!rider) throw new RiderStoreError('not-found');
    await this.db.run('meta', 'readwrite', (tx) => {
      tx.objectStore('meta').put({ key: CURRENT, value: id });
    });
    return this.makeCurrent(rider);
  }

  setLook(lookId: string): Promise<Rider> {
    return this.update({ lookId });
  }

  setScenery(sceneryId: string): Promise<Rider> {
    return this.update({ sceneryId });
  }

  private async update(change: Partial<Rider>): Promise<Rider> {
    const current = (await this.restore()) && this.currentRider();
    if (!current) throw new RiderStoreError('no-rider');
    const rider = { ...current, ...change };
    await this.db.run('riders', 'readwrite', (tx) => {
      tx.objectStore('riders').put(rider);
    });
    return this.makeCurrent(rider);
  }

  private async readCurrent(): Promise<Rider | null> {
    const kept = await this.db.run<{ value: string } | undefined>('meta', 'readonly', (tx) =>
      tx.objectStore('meta').get(CURRENT),
    );
    // A rider added or chosen while the device was being read stays current.
    if (this.currentRider()) return this.currentRider();
    const rider = kept ? await this.get(kept.value) : null;
    return this.currentRider() ?? this.makeCurrent(rider);
  }

  private async get(id: string): Promise<Rider | null> {
    const rider = await this.db.run<Rider | undefined>('riders', 'readonly', (tx) =>
      tx.objectStore('riders').get(id),
    );
    return rider ?? null;
  }

  private makeCurrent<T extends Rider | null>(rider: T): T {
    this.currentRider.set(rider);
    this.restored = Promise.resolve(rider);
    return rider;
  }
}
