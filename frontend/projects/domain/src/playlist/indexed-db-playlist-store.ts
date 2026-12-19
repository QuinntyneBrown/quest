import { Injectable, inject } from '@angular/core';
import {
  PlaylistError,
  type PlaylistStore,
  type PlaylistVideo,
  type VideoDetails,
} from '@quest/api';
import { QuestDb } from '../storage/quest-db';

/** The most videos a playlist holds: far more than a ride plays, and a bound on what is kept. */
export const MAX_VIDEOS = 200;

interface StoredPlaylist {
  readonly riderId: string;
  readonly videos: PlaylistVideo[];
}

/**
 * Each rider's playlist in the `playlists` store of the `quest` database, one record per rider.
 * Every change reads the list and writes it back in one transaction, so two changes cannot
 * lose each other's work.
 */
@Injectable()
export class IndexedDbPlaylistStore implements PlaylistStore {
  private readonly db = inject(QuestDb);

  async list(riderId: string): Promise<PlaylistVideo[]> {
    const kept = await this.db.run<StoredPlaylist | undefined>('playlists', 'readonly', (tx) =>
      tx.objectStore('playlists').get(riderId),
    );
    return kept?.videos ?? [];
  }

  add(riderId: string, videos: readonly PlaylistVideo[], at?: number): Promise<PlaylistVideo[]> {
    return this.change(riderId, (list) => {
      const ids = new Set(list.map((video) => video.id));
      for (const video of videos) {
        if (ids.has(video.id)) throw new PlaylistError('duplicate');
        ids.add(video.id);
      }
      if (ids.size > MAX_VIDEOS) throw new PlaylistError('full');
      const index = Math.min(Math.max(at ?? list.length, 0), list.length);
      return [...list.slice(0, index), ...videos, ...list.slice(index)];
    });
  }

  remove(riderId: string, id: string): Promise<PlaylistVideo[]> {
    return this.change(riderId, (list) => list.filter((video) => video.id !== id));
  }

  move(riderId: string, id: string, to: number): Promise<PlaylistVideo[]> {
    return this.change(riderId, (list) => {
      const video = list.find((other) => other.id === id);
      if (!video) return list;
      const rest = list.filter((other) => other !== video);
      const index = Math.min(Math.max(Math.trunc(to), 0), rest.length);
      return [...rest.slice(0, index), video, ...rest.slice(index)];
    });
  }

  describe(riderId: string, id: string, details: VideoDetails): Promise<PlaylistVideo[]> {
    return this.change(riderId, (list) =>
      list.map((video) =>
        video.id === id ? { id, title: details.title, channel: details.channel } : video,
      ),
    );
  }

  private async change(
    riderId: string,
    edit: (videos: PlaylistVideo[]) => PlaylistVideo[],
  ): Promise<PlaylistVideo[]> {
    let next: PlaylistVideo[] = [];
    let refusal: unknown = null;
    await this.db.run('playlists', 'readwrite', (tx) => {
      const store = tx.objectStore('playlists');
      const read = store.get(riderId) as IDBRequest<StoredPlaylist | undefined>;
      read.onsuccess = () => {
        const list = read.result?.videos ?? [];
        try {
          next = edit(list);
        } catch (error) {
          refusal = error;
          next = list;
          return;
        }
        if (next !== list) store.put({ riderId, videos: next } satisfies StoredPlaylist);
      };
    });
    if (refusal) throw refusal;
    return next;
  }
}
