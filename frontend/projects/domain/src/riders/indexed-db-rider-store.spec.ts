import { TestBed } from '@angular/core/testing';
import { CLOCK, RiderStoreError } from '@quest/api';
import { FakeClock } from '../clock/fake-clock';
import { IndexedDbRiderStore } from './indexed-db-rider-store';

describe('IndexedDbRiderStore', () => {
  let clock: FakeClock;
  /** A store on a newly opened app; the fake database is kept, as the device keeps it. */
  const open = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: CLOCK, useValue: clock }, IndexedDbRiderStore],
    });
    return TestBed.inject(IndexedDbRiderStore);
  };
  const code = (attempt: Promise<unknown>) =>
    attempt.then(
      () => null,
      (error: unknown) => (error instanceof RiderStoreError ? error.code : error),
    );

  beforeEach(() => {
    clock = new FakeClock(1000);
  });

  it('has no riders and no current rider on a new device', async () => {
    const store = open();
    expect(await store.restore()).toBeNull();
    expect(store.current()).toBeNull();
    expect(await store.list()).toEqual([]);
  });

  it('adds a rider, trimmed, and makes them current', async () => {
    const store = open();
    const quinn = await store.add('  Quinn ');
    expect(quinn).toMatchObject({ name: 'Quinn', lookId: null, sceneryId: null, createdAt: 1000 });
    expect(quinn.id).toBeTruthy();
    expect(store.current()).toEqual(quinn);
  });

  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['x'.repeat(31), 'too-long'],
    [' quinn ', 'duplicate'],
  ])('refuses to add %j, with the code %s, and adds nobody', async (name, refusal) => {
    const store = open();
    const quinn = await store.add('Quinn');
    expect(await code(store.add(name))).toBe(refusal);
    expect(await store.list()).toEqual([quinn]);
    expect(store.current()).toEqual(quinn);
  });

  it('lists riders in the order they were added', async () => {
    const store = open();
    for (const name of ['Quinn', 'Maya', 'Dev']) {
      await store.add(name);
      clock.advance(1);
    }
    expect((await store.list()).map((rider) => rider.name)).toEqual(['Quinn', 'Maya', 'Dev']);
  });

  it('keeps the riders and the chosen one through a reopen', async () => {
    let store = open();
    const quinn = await store.add('Quinn');
    clock.advance(1);
    await store.add('Maya');
    await store.choose(quinn.id);

    store = open();
    expect(store.current()).toBeNull();
    expect(await store.restore()).toEqual(quinn);
    expect(store.current()).toEqual(quinn);
    expect((await store.list()).map((rider) => rider.name)).toEqual(['Quinn', 'Maya']);
  });

  it('refuses to choose a rider who is not on the device, and keeps the current one', async () => {
    const store = open();
    const quinn = await store.add('Quinn');
    expect(await code(store.choose('nobody'))).toBe('not-found');
    expect(store.current()).toEqual(quinn);
  });

  it('sets the look and the scenery of the current rider only', async () => {
    let store = open();
    const quinn = await store.add('Quinn');
    clock.advance(1);
    const maya = await store.add('Maya');
    await store.setLook('racer');
    await store.setScenery('lakeside');
    expect(store.current()).toEqual({ ...maya, lookId: 'racer', sceneryId: 'lakeside' });

    store = open();
    expect(await store.list()).toEqual([
      quinn,
      { ...maya, lookId: 'racer', sceneryId: 'lakeside' },
    ]);
  });

  it('refuses a look or a scenery while nobody is riding', async () => {
    const store = open();
    expect(await code(store.setLook('racer'))).toBe('no-rider');
    expect(await code(store.setScenery('lakeside'))).toBe('no-rider');
  });

  it('forgets a current rider who is no longer on the device', async () => {
    let store = open();
    await store.add('Quinn');
    const db = await new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open('quest');
      request.onsuccess = () => resolve(request.result);
    });
    await new Promise<void>((resolve) => {
      const tx = db.transaction('riders', 'readwrite');
      tx.objectStore('riders').clear();
      tx.oncomplete = () => resolve();
    });
    db.close();

    store = open();
    expect(await store.restore()).toBeNull();
  });

  it('reads the device once for restore, however often it is asked', async () => {
    const store = open();
    await store.add('Quinn');
    const [first, second] = await Promise.all([store.restore(), store.restore()]);
    expect(second).toBe(first);
  });
});
