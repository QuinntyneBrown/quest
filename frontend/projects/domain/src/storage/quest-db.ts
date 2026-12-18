import { DestroyRef, Injectable, inject } from '@angular/core';

/** The object stores of the `quest` database. */
export type QuestStore = 'riders' | 'rides' | 'samples' | 'playlists' | 'meta';

const NAME = 'quest';
const VERSION = 1;

/** Each version's changes, applied in order from the version the device has. */
function upgrade(db: IDBDatabase, from: number): void {
  if (from < 1) {
    db.createObjectStore('riders', { keyPath: 'id' });
    const rides = db.createObjectStore('rides', { keyPath: 'id' });
    rides.createIndex('byRider', 'riderId');
    rides.createIndex('byRiderRoute', ['riderId', 'routeId']);
    db.createObjectStore('samples', { keyPath: ['rideId', 't'] });
    db.createObjectStore('playlists', { keyPath: 'riderId' });
    db.createObjectStore('meta', { keyPath: 'key' });
  }
}

/**
 * The rider's record on the device: the IndexedDB database `quest`. It opens on first use and
 * closes when the app's injector is destroyed. The stores in `storage/` read and write through
 * `run`; nothing else touches `indexedDB`.
 */
@Injectable({ providedIn: 'root' })
export class QuestDb {
  private connection: Promise<IDBDatabase> | null = null;
  private db: IDBDatabase | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.close());
  }

  /** The open database; the first call opens it, and upgrades it if the device has an older one. */
  open(): Promise<IDBDatabase> {
    return (this.connection ??= new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(NAME, VERSION);
      request.onupgradeneeded = (event) => upgrade(request.result, event.oldVersion);
      request.onsuccess = () => {
        // Closed while it was opening: do not leave the connection behind.
        if (!this.connection) return request.result.close();
        this.db = request.result;
        // Another tab holding a newer Quest must not be blocked by this one.
        this.db.onversionchange = () => this.close();
        resolve(this.db);
      };
      request.onerror = () => {
        this.connection = null;
        reject(request.error);
      };
    }));
  }

  /**
   * Runs `work` in one transaction and resolves, once the transaction has completed, with the
   * result of the request `work` returns. If any part fails the whole transaction is undone and
   * the promise rejects.
   */
  async run<T = void>(
    stores: QuestStore | QuestStore[],
    mode: IDBTransactionMode,
    work: (tx: IDBTransaction) => IDBRequest<T> | void,
  ): Promise<T | undefined> {
    const db = await this.open();
    return new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      let request: IDBRequest<T> | void;
      tx.oncomplete = () => resolve(request?.result);
      tx.onabort = () => reject(tx.error);
      try {
        request = work(tx);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  }

  /** Closes the connection; the next use opens it again. */
  close(): void {
    this.db?.close();
    this.db = null;
    this.connection = null;
  }
}
