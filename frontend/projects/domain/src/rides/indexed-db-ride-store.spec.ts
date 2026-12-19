import { TestBed } from '@angular/core/testing';
import { type RideSample, type RideStart, RideStoreError, type RideSummary } from '@quest/api';
import { IndexedDbRideStore } from './indexed-db-ride-store';

const start = (id: string, riderId = 'quinn', routeId = 'pyramid-30'): RideStart => ({
  id,
  riderId,
  routeId,
  sceneryId: null,
  startedAt: 1000,
});
const sample = (t: number): RideSample => ({
  t,
  lap: 1,
  segment: 1,
  kind: 'work',
  cadence: 86,
  resistance: 12,
  targetResistance: 12,
  watts: 183.4,
});
const summary: RideSummary = {
  duration: 3,
  lapsFinished: 0,
  averagePower: 183.4,
  maxPower: 183.4,
  averageCadence: 86,
  maxCadence: 86,
  outputKj: 0.5502,
  workEnergyKj: 0.5502,
  endedEarly: true,
  intensity: [{ second: 2, level: 6 }],
};

describe('IndexedDbRideStore', () => {
  /** A store on a newly opened app; the fake database is kept, as the device keeps it. */
  const open = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [IndexedDbRideStore] });
    return TestBed.inject(IndexedDbRideStore);
  };
  const code = (attempt: Promise<unknown>) =>
    attempt.then(
      () => null,
      (error: unknown) => (error instanceof RideStoreError ? error.code : error),
    );

  it('has no ride it was not given', async () => {
    const store = open();
    expect(await store.get('nowhere')).toBeNull();
    expect(await store.samples('nowhere')).toEqual([]);
  });

  it('opens a ride, with no summary yet', async () => {
    const store = open();
    await store.open(start('r1'));
    expect(await store.get('r1')).toEqual({ ...start('r1'), status: 'open', summary: null });
  });

  it('keeps the seconds of a ride in order, and apart from another ride’s', async () => {
    const store = open();
    await store.open(start('r1'));
    await store.open(start('r2'));
    await store.append('r1', sample(2));
    await store.append('r2', sample(1));
    await store.append('r1', sample(1));
    await store.append('r1', sample(3));
    expect((await store.samples('r1')).map((second) => second.t)).toEqual([1, 2, 3]);
    expect(await store.samples('r2')).toEqual([sample(1)]);
  });

  it('closes a ride with what it came to', async () => {
    const store = open();
    await store.open(start('r1'));
    const record = await store.close('r1', summary);
    expect(record).toEqual({ ...start('r1'), status: 'closed', summary });
    expect(await store.get('r1')).toEqual(record);
  });

  it('keeps the ride and its seconds through a reopen', async () => {
    let store = open();
    await store.open(start('r1'));
    await store.append('r1', sample(1));
    await store.close('r1', summary);
    store = open();
    expect((await store.get('r1'))?.summary).toEqual(summary);
    expect(await store.samples('r1')).toEqual([sample(1)]);
  });

  it('refuses a second, or an ending, for a ride it does not have', async () => {
    const store = open();
    expect(await code(store.append('nowhere', sample(1)))).toBe('not-found');
    expect(await code(store.close('nowhere', summary))).toBe('not-found');
    expect(await store.samples('nowhere')).toEqual([]);
  });

  it('refuses a second, or another ending, for a ride that has ended', async () => {
    const store = open();
    await store.open(start('r1'));
    await store.close('r1', summary);
    expect(await code(store.append('r1', sample(1)))).toBe('closed');
    expect(await code(store.close('r1', { ...summary, duration: 99 }))).toBe('closed');
    expect((await store.get('r1'))?.summary?.duration).toBe(3);
  });
});
