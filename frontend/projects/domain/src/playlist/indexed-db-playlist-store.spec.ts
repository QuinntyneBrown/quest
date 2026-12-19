import { TestBed } from '@angular/core/testing';
import { IDBFactory } from 'fake-indexeddb';
import { PlaylistError, type PlaylistVideo } from '@quest/api';
import { IndexedDbPlaylistStore, MAX_VIDEOS } from './indexed-db-playlist-store';

const video = (id: string, title: string | null = 'Video ' + id): PlaylistVideo => ({
  id,
  title,
  channel: title ? 'Channel' : null,
});
const ids = (videos: readonly PlaylistVideo[]) => videos.map((v) => v.id);

describe('IndexedDbPlaylistStore', () => {
  /** A store on a newly opened app; the fake database is kept, as the device keeps it. */
  const open = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [IndexedDbPlaylistStore] });
    return TestBed.inject(IndexedDbPlaylistStore);
  };
  const code = (attempt: Promise<unknown>) =>
    attempt.then(
      () => null,
      (error: unknown) => (error instanceof PlaylistError ? error.code : error),
    );

  beforeEach(() => {
    globalThis.indexedDB = new IDBFactory();
  });

  it('gives a rider with no playlist an empty one', async () => {
    expect(await open().list('quinn')).toEqual([]);
  });

  it('adds videos at the end, in order, and keeps them when the app is opened again', async () => {
    const store = open();
    await store.add('quinn', [video('a')]);

    const list = await store.add('quinn', [video('b'), video('c')]);

    expect(ids(list)).toEqual(['a', 'b', 'c']);
    expect(await open().list('quinn')).toEqual([video('a'), video('b'), video('c')]);
  });

  it('keeps each rider’s playlist apart', async () => {
    const store = open();
    await store.add('quinn', [video('a')]);
    await store.add('maya', [video('b')]);
    await store.remove('maya', 'a');

    expect(ids(await store.list('quinn'))).toEqual(['a']);
    expect(ids(await store.list('maya'))).toEqual(['b']);
  });

  it('adds a video at a place, as when a removal is undone', async () => {
    const store = open();
    await store.add('quinn', [video('a'), video('c')]);

    expect(ids(await store.add('quinn', [video('b')], 1))).toEqual(['a', 'b', 'c']);
    expect(ids(await store.add('quinn', [video('z')], 99))).toEqual(['a', 'b', 'c', 'z']);
    expect(ids(await store.add('quinn', [video('0')], -3))).toEqual(['0', 'a', 'b', 'c', 'z']);
  });

  it('refuses a video that is in the playlist already, and adds none of its batch', async () => {
    const store = open();
    await store.add('quinn', [video('a')]);

    expect(await code(store.add('quinn', [video('b'), video('a')]))).toBe('duplicate');
    expect(await code(store.add('quinn', [video('c'), video('c')]))).toBe('duplicate');
    expect(ids(await store.list('quinn'))).toEqual(['a']);
  });

  it('refuses to grow past what a playlist holds', async () => {
    const store = open();
    const full = Array.from({ length: MAX_VIDEOS }, (_, index) => video('v' + index));
    await store.add('quinn', full);

    expect(await code(store.add('quinn', [video('one-more')]))).toBe('full');
    expect(await store.list('quinn')).toHaveLength(MAX_VIDEOS);
  });

  it('removes a video, and leaves the list alone when it is not there', async () => {
    const store = open();
    await store.add('quinn', [video('a'), video('b'), video('c')]);

    expect(ids(await store.remove('quinn', 'b'))).toEqual(['a', 'c']);
    expect(ids(await store.remove('quinn', 'nope'))).toEqual(['a', 'c']);
    expect(ids(await open().list('quinn'))).toEqual(['a', 'c']);
  });

  it('moves a video to a place, and no further than the ends', async () => {
    const store = open();
    await store.add('quinn', [video('a'), video('b'), video('c'), video('d')]);

    expect(ids(await store.move('quinn', 'a', 2))).toEqual(['b', 'c', 'a', 'd']);
    expect(ids(await store.move('quinn', 'd', 0))).toEqual(['d', 'b', 'c', 'a']);
    expect(ids(await store.move('quinn', 'b', 99))).toEqual(['d', 'c', 'a', 'b']);
    expect(ids(await store.move('quinn', 'a', -5))).toEqual(['a', 'd', 'c', 'b']);
    expect(ids(await store.move('quinn', 'nope', 1))).toEqual(['a', 'd', 'c', 'b']);
    expect(ids(await open().list('quinn'))).toEqual(['a', 'd', 'c', 'b']);
  });

  it('keeps a title once it is known', async () => {
    const store = open();
    await store.add('quinn', [video('a', null), video('b')]);

    await store.describe('quinn', 'a', { title: 'Now known', channel: 'Its channel' });

    expect(await open().list('quinn')).toEqual([
      { id: 'a', title: 'Now known', channel: 'Its channel' },
      video('b'),
    ]);
  });

  it('does not lose a change made while another is being kept', async () => {
    const store = open();

    await Promise.all([
      store.add('quinn', [video('a')]),
      store.add('quinn', [video('b')]),
      store.add('quinn', [video('c')]),
    ]);

    expect(ids(await store.list('quinn')).sort()).toEqual(['a', 'b', 'c']);
  });
});
