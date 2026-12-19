import type { Page } from '@playwright/test';
/** A rider to put on the device: a name, or a name with the rider's own choices. */
export type SeedRider = string | { name: string; lookId?: string; sceneryId?: string };
/** A finished ride to put on the device. `rider` is the rider's place among those seeded, from 1. */
export interface SeedRide {
  rider: number;
  routeId: string;
  /** When it started, in milliseconds since the epoch. */
  startedAt: number;
  duration: number;
  outputKj: number;
  workEnergyKj: number;
  endedEarly?: boolean;
}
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
/** A video as the device keeps it in a playlist. */
export interface StoredVideo {
  id: string;
  title: string | null;
  channel: string | null;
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
  /** Puts finished rides on the device, for riders already seeded. Their IDs are `ride-1` on. */
  async addRides(rides: SeedRide[]) {
    await this.page.evaluate(async (rides) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('quest');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction('rides', 'readwrite');
        rides.forEach((ride, index) =>
          tx.objectStore('rides').put({
            id: 'ride-' + (index + 1),
            riderId: 'rider-' + ride.rider,
            routeId: ride.routeId,
            sceneryId: null,
            startedAt: ride.startedAt,
            status: 'closed',
            summary: {
              duration: ride.duration,
              lapsFinished: 0,
              averagePower: 150,
              maxPower: 300,
              averageCadence: 80,
              maxCadence: 100,
              outputKj: ride.outputKj,
              workEnergyKj: ride.workEnergyKj,
              endedEarly: ride.endedEarly ?? false,
              intensity: [],
            },
          }),
        );
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    }, rides);
  }
  /**
   * Puts a finished ride on the device with a sample for each second, ridden at a steady power
   * from the first second to the last, so that a later ride on the route has a best to race.
   * The route is read from the app's own files. It resolves with the ride's work energy in kJ.
   */
  async addSteadyRide(ride: {
    rider: number;
    routeId: string;
    watts: number;
    id?: string;
    startedAt?: number;
  }) {
    return this.page.evaluate(async (ride) => {
      const route = (await (await fetch(`/routes/${ride.routeId}.json`)).json()) as {
        laps: number;
        segments: { kind: string; seconds: number }[];
      };
      const first = route.segments[0];
      const last = route.segments[route.segments.length - 1];
      const lap = route.segments.slice(1, -1);
      const timeline = [first, ...Array.from({ length: route.laps }, () => lap).flat(), last];
      const id = ride.id ?? 'steady-ride';
      const samples: object[] = [];
      let t = 0;
      let workSeconds = 0;
      timeline.forEach((segment, index) => {
        for (let second = 0; second < segment.seconds; second++) {
          if (segment.kind === 'work') workSeconds++;
          samples.push({
            rideId: id,
            t: ++t,
            lap: 0,
            segment: index,
            kind: segment.kind,
            cadence: 80,
            resistance: 12,
            targetResistance: 12,
            watts: ride.watts,
          });
        }
      });
      const workEnergyKj = (workSeconds * ride.watts) / 1000;
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('quest');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(['rides', 'samples'], 'readwrite');
        tx.objectStore('rides').put({
          id,
          riderId: 'rider-' + ride.rider,
          routeId: ride.routeId,
          sceneryId: null,
          startedAt: ride.startedAt ?? 1_700_000_000_000,
          status: 'closed',
          summary: {
            duration: t,
            lapsFinished: route.laps,
            averagePower: ride.watts,
            maxPower: ride.watts,
            averageCadence: 80,
            maxCadence: 80,
            outputKj: (t * ride.watts) / 1000,
            workEnergyKj,
            endedEarly: false,
            intensity: [],
          },
        });
        samples.forEach((sample) => tx.objectStore('samples').put(sample));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return workEnergyKj;
    }, ride);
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
  /** Puts a playlist on the device for the rider with this name. */
  setPlaylist(rider: string, videos: StoredVideo[]) {
    return this.page.evaluate(
      async ({ rider, videos }) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const request = indexedDB.open('quest');
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const riders = await new Promise<{ id: string; name: string }[]>((resolve, reject) => {
          const request = db.transaction('riders').objectStore('riders').getAll();
          request.onsuccess = () => resolve(request.result as { id: string; name: string }[]);
          request.onerror = () => reject(request.error);
        });
        const riderId = riders.find((other) => other.name === rider)?.id;
        if (!riderId) throw new Error('No rider named ' + rider);
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('playlists', 'readwrite');
          tx.objectStore('playlists').put({ riderId, videos });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
        db.close();
      },
      { rider, videos },
    );
  }
  /** The IDs of the videos the device keeps for the rider with this name, in order. */
  playlist(rider: string) {
    return this.page.evaluate(async (rider) => {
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
      const riders = await all<{ id: string; name: string }>('riders');
      const lists = await all<{ riderId: string; videos: { id: string }[] }>('playlists');
      db.close();
      const riderId = riders.find((other) => other.name === rider)?.id;
      return (lists.find((list) => list.riderId === riderId)?.videos ?? []).map((v) => v.id);
    }, rider);
  }
  /** One rider, Quinn, who is riding: what most specs need to get past the riders page. */
  quinn() {
    return this.riders(['Quinn'], 'Quinn');
  }
}
