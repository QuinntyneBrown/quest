import type { Page } from '@playwright/test';
/** A rider to put on the device: a name, or a name with the rider's own choices. */
export type SeedRider = string | { name: string; lookId?: string; sceneryId?: string };
/** A ride as the device keeps it. */
export interface StoredRide {
  id: string;
  riderId: string;
  routeId: string;
  sceneryId: string | null;
  startedAt: number;
  status: 'open' | 'closed';
  summary: null | {
    duration: number;
    lapsFinished: number;
    averagePower: number;
    maxPower: number;
    averageCadence: number;
    maxCadence: number;
    outputKj: number;
    workEnergyKj: number;
    endedEarly: boolean;
    intensity: { second: number; level: number }[];
  };
}
/** A rider as the device keeps it. */
export interface StoredRider {
  id: string;
  name: string;
  lookId: string | null;
  sceneryId: string | null;
  createdAt: number;
}
/** What is kept on the device before a spec starts: its riders and who is riding. */
export class Device {
  constructor(private readonly page: Page) {}
  /**
   * Puts riders on the device, in order, and makes `current` the one riding (nobody when it is
   * omitted). Quest is opened once so that it creates its own database; the spec then opens the
   * page it is about.
   */
  async riders(riders: SeedRider[], current?: string) {
    const seeds = riders.map((rider) => (typeof rider === 'string' ? { name: rider } : rider));
    await this.page.goto('/riders');
    await this.page.getByRole('heading', { level: 1 }).waitFor();
    await this.page.evaluate(
      async ({ seeds, current }) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('quest');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(['riders', 'meta'], 'readwrite');
          seeds.forEach((seed, index) => {
            const id = 'rider-' + (index + 1);
            tx.objectStore('riders').put({
              id,
              name: seed.name,
              lookId: seed.lookId ?? null,
              sceneryId: seed.sceneryId ?? null,
              createdAt: 1000 + index,
            });
            if (seed.name === current)
              tx.objectStore('meta').put({ key: 'currentRiderId', value: id });
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      },
      { seeds, current },
    );
  }
  /** What the device keeps now: every rider, in the order added, and the ID of the one riding. */
  stored() {
    return this.page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('quest');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const read = <T>(store: string, key?: string) =>
        new Promise<T>((resolve, reject) => {
          const source = db.transaction(store).objectStore(store);
          const request = key ? source.get(key) : source.getAll();
          request.onsuccess = () => resolve(request.result as T);
          request.onerror = () => reject(request.error);
        });
      const riders = await read<StoredRider[]>('riders');
      const current = await read<{ value: string } | undefined>('meta', 'currentRiderId');
      db.close();
      return {
        riders: riders.sort((a, b) => a.createdAt - b.createdAt),
        currentId: current?.value ?? null,
      };
    });
  }
  /** The rides the device keeps, oldest first, each with the number of seconds recorded. */
  rides() {
    return this.page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('quest');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const all = <T>(store: string) =>
        new Promise<T[]>((resolve, reject) => {
          const request = db.transaction(store).objectStore(store).getAll();
          request.onsuccess = () => resolve(request.result as T[]);
          request.onerror = () => reject(request.error);
        });
      const rides = await all<StoredRide>('rides');
      const samples = await all<{ rideId: string; t: number }>('samples');
      db.close();
      return rides
        .sort((a, b) => a.startedAt - b.startedAt)
        .map((ride) => ({
          ...ride,
          samples: samples.filter((sample) => sample.rideId === ride.id).length,
        }));
    });
  }
  /** One rider, Quinn, who is riding: what most specs need to get past the riders page. */
  quinn() {
    return this.riders(['Quinn'], 'Quinn');
  }
}
