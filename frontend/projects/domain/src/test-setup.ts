// Storage tests never touch a real browser database: fake-indexeddb stands in for IndexedDB, and
// every test starts from an empty one.
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
