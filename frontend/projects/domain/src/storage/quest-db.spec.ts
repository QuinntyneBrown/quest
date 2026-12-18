import { TestBed } from '@angular/core/testing';
import { QuestDb } from './quest-db';

const ride = (id: string, riderId: string, routeId: string) => ({ id, riderId, routeId });

describe('QuestDb', () => {
  const db = () => TestBed.inject(QuestDb);
  /** Destroys the app injector, as closing Quest does, and gives the next one a fresh QuestDb. */
  const closeApp = () => TestBed.resetTestingModule();

  it('starts every test from an empty database', async () => {
    expect(await indexedDB.databases()).toEqual([]);
  });

  it('opens the quest database at version 1 with its five stores and both indexes', async () => {
    const connection = await db().open();
    expect(connection.name).toBe('quest');
    expect(connection.version).toBe(1);
    expect([...connection.objectStoreNames]).toEqual([
      'meta',
      'playlists',
      'riders',
      'rides',
      'samples',
    ]);
    const tx = connection.transaction(['riders', 'rides', 'samples', 'playlists', 'meta']);
    expect(tx.objectStore('riders').keyPath).toBe('id');
    expect(tx.objectStore('rides').keyPath).toBe('id');
    expect(tx.objectStore('samples').keyPath).toEqual(['rideId', 't']);
    expect(tx.objectStore('playlists').keyPath).toBe('riderId');
    expect(tx.objectStore('meta').keyPath).toBe('key');
    const rides = tx.objectStore('rides');
    expect([...rides.indexNames]).toEqual(['byRider', 'byRiderRoute']);
    expect(rides.index('byRider').keyPath).toBe('riderId');
    expect(rides.index('byRiderRoute').keyPath).toEqual(['riderId', 'routeId']);
  });

  it('does not open until first use, then keeps one connection', async () => {
    const quest = db();
    expect(await indexedDB.databases()).toEqual([]);
    const [first, second] = await Promise.all([quest.open(), quest.open()]);
    expect(second).toBe(first);
  });

  it('returns a ride written before the database was closed and reopened', async () => {
    await db().run('rides', 'readwrite', (tx) =>
      tx.objectStore('rides').put(ride('r1', 'ann', 'pyramid')),
    );
    closeApp();
    const read = await db().run('rides', 'readonly', (tx) => tx.objectStore('rides').get('r1'));
    expect(read).toEqual(ride('r1', 'ann', 'pyramid'));
  });

  it('closes its connection when the app injector is destroyed', async () => {
    const connection = await db().open();
    closeApp();
    // A closed connection refuses a transaction with an InvalidStateError.
    expect(() => connection.transaction('rides')).toThrowError(
      expect.objectContaining({ name: 'InvalidStateError' }),
    );
  });

  it('opens again after it was closed', async () => {
    const quest = db();
    const first = await quest.open();
    quest.close();
    expect(await quest.open()).not.toBe(first);
  });

  it('finds a rider’s rides, and their rides on one route, through the indexes', async () => {
    await db().run('rides', 'readwrite', (tx) => {
      const store = tx.objectStore('rides');
      store.put(ride('r1', 'ann', 'pyramid'));
      store.put(ride('r2', 'ann', 'tabata'));
      store.put(ride('r3', 'ben', 'pyramid'));
    });
    const ids = async (index: string, key: IDBValidKey) =>
      (
        await db().run('rides', 'readonly', (tx) =>
          tx.objectStore('rides').index(index).getAll(key),
        )
      )?.map((found: { id: string }) => found.id);
    expect(await ids('byRider', 'ann')).toEqual(['r1', 'r2']);
    expect(await ids('byRiderRoute', ['ann', 'pyramid'])).toEqual(['r1']);
  });

  it('keeps samples by ride and second, in order', async () => {
    await db().run('samples', 'readwrite', (tx) => {
      const store = tx.objectStore('samples');
      store.put({ rideId: 'r1', t: 2 });
      store.put({ rideId: 'r2', t: 1 });
      store.put({ rideId: 'r1', t: 1 });
    });
    const ofRide = await db().run('samples', 'readonly', (tx) =>
      tx.objectStore('samples').getAll(IDBKeyRange.bound(['r1', 0], ['r1', Infinity])),
    );
    expect(ofRide).toEqual([
      { rideId: 'r1', t: 1 },
      { rideId: 'r1', t: 2 },
    ]);
  });

  it('rejects, and writes nothing, when the work fails', async () => {
    const failed = db().run('riders', 'readwrite', (tx) => {
      tx.objectStore('riders').put({ id: 'ann' });
      tx.objectStore('riders').add({ noId: true });
    });
    await expect(failed).rejects.toBeDefined();
    expect(await db().run('riders', 'readonly', (tx) => tx.objectStore('riders').count())).toBe(0);
  });

  it('upgrades from version 0 once and leaves version 1 as it is', async () => {
    await db().run('meta', 'readwrite', (tx) => tx.objectStore('meta').put({ key: 'k', value: 1 }));
    closeApp();
    const connection = await db().open();
    expect(connection.version).toBe(1);
    expect(await db().run('meta', 'readonly', (tx) => tx.objectStore('meta').get('k'))).toEqual({
      key: 'k',
      value: 1,
    });
  });
});
