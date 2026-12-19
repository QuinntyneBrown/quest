import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import {
  PLAYLIST_STORE,
  PlaylistError,
  type PlaylistStore,
  type PlaylistVideo,
  RIDER_STORE,
  type Rider,
  VIDEO_METADATA,
  type VideoDetails,
} from '@quest/api';
import { PlaylistEditor } from './playlist-editor';

const A = 'aaaaaaaaaaa';
const B = 'bbbbbbbbbbb';
const C = 'ccccccccccc';
const watch = (id: string) => 'https://www.youtube.com/watch?v=' + id;
const titled = (id: string): PlaylistVideo => ({ id, title: 'Title ' + id[0], channel: 'Channel' });
const untitled = (id: string): PlaylistVideo => ({ id, title: null, channel: null });
const rider = (id: string) => ({ id, name: id }) as Rider;

/** A playlist store in memory, which can be made to fail. */
class MemoryStore implements PlaylistStore {
  readonly lists = new Map<string, PlaylistVideo[]>();
  broken = false;
  private of(riderId: string) {
    if (this.broken) throw new Error('The device could not be read');
    return this.lists.get(riderId) ?? [];
  }
  private keep(riderId: string, list: PlaylistVideo[]) {
    this.lists.set(riderId, list);
    return Promise.resolve(list);
  }
  async list(riderId: string) {
    return this.of(riderId);
  }
  async add(riderId: string, videos: readonly PlaylistVideo[], at?: number) {
    const list = this.of(riderId);
    if (videos.some((video) => list.some((other) => other.id === video.id)))
      throw new PlaylistError('duplicate');
    const index = at ?? list.length;
    return this.keep(riderId, [...list.slice(0, index), ...videos, ...list.slice(index)]);
  }
  async remove(riderId: string, id: string) {
    return this.keep(
      riderId,
      this.of(riderId).filter((video) => video.id !== id),
    );
  }
  async move(riderId: string, id: string, to: number) {
    const list = this.of(riderId);
    const rest = list.filter((video) => video.id !== id);
    const moved = list.find((video) => video.id === id);
    return this.keep(riderId, moved ? [...rest.slice(0, to), moved, ...rest.slice(to)] : list);
  }
  async describe(riderId: string, id: string, details: VideoDetails) {
    return this.keep(
      riderId,
      this.of(riderId).map((video) => (video.id === id ? { id, ...details } : video)),
    );
  }
}

describe('PlaylistEditor', () => {
  let store: MemoryStore;
  let current: ReturnType<typeof signal<Rider | null>>;
  /** What YouTube does when asked about a video. */
  let youtube: (id: string) => Promise<VideoDetails>;
  let asked: string[];
  let editor: PlaylistEditor;
  const ids = () => editor.videos()?.map((video) => video.id);
  const code = (attempt: Promise<unknown>) =>
    attempt.then(
      () => null,
      (error: unknown) => (error instanceof PlaylistError ? error.code : error),
    );

  beforeEach(() => {
    store = new MemoryStore();
    current = signal<Rider | null>(rider('quinn'));
    asked = [];
    youtube = (id) => Promise.resolve({ title: 'Title ' + id[0], channel: 'Channel' });
    TestBed.configureTestingModule({
      providers: [
        PlaylistEditor,
        { provide: PLAYLIST_STORE, useValue: store },
        { provide: RIDER_STORE, useValue: { current } },
        {
          provide: VIDEO_METADATA,
          useValue: {
            describe: (id: string) => {
              asked.push(id);
              return youtube(id);
            },
          },
        },
      ],
    });
    editor = TestBed.inject(PlaylistEditor);
  });

  it('has no list until it is read, then the current rider’s own', async () => {
    store.lists.set('quinn', [titled(A)]);
    store.lists.set('maya', [titled(B)]);
    expect(editor.videos()).toBeNull();

    await editor.load();

    expect(editor.videos()).toEqual([titled(A)]);
    expect(editor.failed()).toBe(false);
  });

  it('says so when the playlist could not be read, and reads it on the next try', async () => {
    store.broken = true;
    await editor.load();
    expect(editor.failed()).toBe(true);
    expect(editor.videos()).toBeNull();

    store.broken = false;
    await editor.load();

    expect(editor.failed()).toBe(false);
    expect(editor.videos()).toEqual([]);
  });

  it('adds the video at an address to the end, with its title, and keeps it', async () => {
    store.lists.set('quinn', [titled(A)]);
    await editor.load();

    const added = await editor.add('  https://youtu.be/' + B + '?t=3 ');

    expect(added).toEqual(titled(B));
    expect(ids()).toEqual([A, B]);
    expect(store.lists.get('quinn')).toEqual([titled(A), titled(B)]);
  });

  it.each([
    ['', 'empty'],
    ['https://example.com/x', 'not-youtube'],
    ['https://www.youtube.com/watch?v=aaaaaaaaaa', 'bad-id'],
    ['https://www.youtube.com/playlist?list=PLx9cQ2rVb7kE3', 'playlist'],
    [watch(A), 'duplicate'],
  ])('refuses %j as %s without asking YouTube, and adds nothing', async (address, refusal) => {
    store.lists.set('quinn', [titled(A)]);
    await editor.load();

    expect(await code(editor.add(address))).toBe(refusal);
    expect(asked).toEqual([]);
    expect(store.lists.get('quinn')).toEqual([titled(A)]);
  });

  it.each(['not-found', 'private'] as const)(
    'refuses a video YouTube says is %s, and adds nothing',
    async (refusal) => {
      await editor.load();
      youtube = () => Promise.reject(new PlaylistError(refusal));

      expect(await code(editor.add(watch(A)))).toBe(refusal);
      expect(ids()).toEqual([]);
    },
  );

  it('adds a video without its title when YouTube cannot be reached', async () => {
    await editor.load();
    youtube = () => Promise.reject(new TypeError('Failed to fetch'));

    expect(await editor.add(watch(A))).toEqual(untitled(A));
    expect(store.lists.get('quinn')).toEqual([untitled(A)]);
  });

  it('asks for the titles it does not have when it is read, and keeps them', async () => {
    store.lists.set('quinn', [titled(A), untitled(B), untitled(C)]);

    await editor.load();
    expect(editor.videos()).toEqual([titled(A), untitled(B), untitled(C)]);
    await editor.titled();

    expect(asked).toEqual([B, C]);
    expect(editor.videos()).toEqual([titled(A), titled(B), titled(C)]);
    expect(store.lists.get('quinn')).toEqual([titled(A), titled(B), titled(C)]);
  });

  it('stops asking for titles at the first video YouTube cannot be reached for', async () => {
    store.lists.set('quinn', [untitled(A), untitled(B)]);
    youtube = () => Promise.reject(new TypeError('Failed to fetch'));

    await editor.load();
    await editor.titled();

    expect(asked).toEqual([A]);
    expect(editor.videos()).toEqual([untitled(A), untitled(B)]);
  });

  it('keeps a video YouTube now refuses, and goes on to the next', async () => {
    store.lists.set('quinn', [untitled(A), untitled(B)]);
    youtube = (id) =>
      id === A
        ? Promise.reject(new PlaylistError('not-found'))
        : Promise.resolve({ title: 'Title b', channel: 'Channel' });

    await editor.load();
    await editor.titled();

    expect(editor.videos()).toEqual([untitled(A), titled(B)]);
  });

  it('removes a video and says where it was, and puts it back there', async () => {
    store.lists.set('quinn', [titled(A), titled(B), titled(C)]);
    await editor.load();

    const removed = await editor.remove(B);

    expect(removed).toEqual({ video: titled(B), index: 1 });
    expect(ids()).toEqual([A, C]);
    expect(store.lists.get('quinn')).toEqual([titled(A), titled(C)]);

    await editor.restore(removed.video, removed.index);

    expect(ids()).toEqual([A, B, C]);
    expect(store.lists.get('quinn')).toEqual([titled(A), titled(B), titled(C)]);
  });

  it('leaves a video that was added again alone when its removal is undone', async () => {
    store.lists.set('quinn', [titled(A), titled(B)]);
    await editor.load();
    const removed = await editor.remove(A);
    await editor.add(watch(A));

    await editor.restore(removed.video, removed.index);

    expect(ids()).toEqual([B, A]);
  });

  it('moves a video and keeps the new order', async () => {
    store.lists.set('quinn', [titled(A), titled(B), titled(C)]);
    await editor.load();

    await editor.move(C, 0);

    expect(ids()).toEqual([C, A, B]);
    expect(store.lists.get('quinn')?.map((video) => video.id)).toEqual([C, A, B]);
  });

  it('shows what was there, and fails, when a change could not be kept', async () => {
    store.lists.set('quinn', [titled(A), titled(B)]);
    await editor.load();
    store.broken = true;

    await expect(editor.remove(A)).rejects.toThrow('could not be read');
    await expect(editor.move(A, 1)).rejects.toThrow('could not be read');
    await expect(editor.add(watch(C))).rejects.toThrow('could not be read');
    expect(ids()).toEqual([A, B]);
  });

  it('refuses every change when nobody is riding', async () => {
    current.set(null);

    expect(await code(editor.add(watch(A)))).toBe('no-rider');
    expect(await code(editor.remove(A))).toBe('no-rider');
    expect(await code(editor.move(A, 0))).toBe('no-rider');
  });
});
