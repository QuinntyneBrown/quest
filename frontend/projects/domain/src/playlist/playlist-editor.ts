import { MAX_VIDEOS } from './indexed-db-playlist-store';
import { Injectable, inject, signal } from '@angular/core';
import {
  PLAYLIST_STORE,
  type PlaylistEditorContract,
  PlaylistError,
  type PlaylistVideo,
  RIDER_STORE,
  VIDEO_METADATA,
  type VideoDetails,
} from '@quest/api';
import { parseYouTubeAddress } from './parse-youtube-address';

/**
 * The current rider's playlist as its screen edits it: what is shown is what the device keeps,
 * because every change is written first and shown from what was written. A video YouTube could
 * not be asked about is added without its title, and its title is asked for again the next
 * time the playlist is read.
 */
@Injectable()
export class PlaylistEditor implements PlaylistEditorContract {
  private readonly store = inject(PLAYLIST_STORE);
  private readonly metadata = inject(VIDEO_METADATA);
  private readonly riders = inject(RIDER_STORE);
  private readonly list = signal<readonly PlaylistVideo[] | null>(null);
  private readonly couldNotRead = signal(false);
  private titling: Promise<void> = Promise.resolve();

  readonly videos = this.list.asReadonly();
  readonly failed = this.couldNotRead.asReadonly();

  async load(): Promise<void> {
    this.couldNotRead.set(false);
    this.list.set(null);
    try {
      this.list.set(await this.store.list(this.riderId()));
    } catch {
      this.couldNotRead.set(true);
      return;
    }
    this.titling = this.askForTitles();
  }

  /** Resolves once the titles asked for after `load()` have been answered or given up on. */
  titled(): Promise<void> {
    return this.titling;
  }

  async add(address: string, lookup?: (list: string) => Promise<string[]>): Promise<PlaylistVideo> {
    const riderId = this.riderId();
    const parsed = parseYouTubeAddress(address);
    if (parsed.kind === 'playlist') {
      if (!lookup) throw new PlaylistError('playlist');
      const ids = await lookup(parsed.listId);
      if (
        !ids.length ||
        ids.some((id) => typeof id !== 'string' || !/^[a-zA-Z0-9_-]{11}$/.test(id))
      )
        throw new PlaylistError('playlist');
      const kept = new Set(this.list()?.map((v) => v.id));
      const pending = [...new Set(ids)].filter((id) => !kept.has(id));
      if (!pending.length) throw new PlaylistError('duplicate');
      if (pending.length + kept.size > MAX_VIDEOS) throw new PlaylistError('full');
      const batch: PlaylistVideo[] = [];
      for (let i = 0; i < pending.length; i += 4) {
        batch.push(
          ...(await Promise.all(
            pending.slice(i, i + 4).map(async (id) => ({ id, ...(await this.describe(id)) })),
          )),
        );
      }
      const result = await this.store.add(riderId, batch);
      if (this.riders.current()?.id === riderId) this.list.set(result);
      return batch[0];
    }
    if (this.list()?.some((video) => video.id === parsed.id)) throw new PlaylistError('duplicate');
    const video: PlaylistVideo = { id: parsed.id, ...(await this.describe(parsed.id)) };
    this.list.set(await this.store.add(riderId, [video]));
    return video;
  }

  async remove(id: string): Promise<{ readonly video: PlaylistVideo; readonly index: number }> {
    const before = this.list() ?? [];
    const index = before.findIndex((video) => video.id === id);
    this.list.set(await this.store.remove(this.riderId(), id));
    return { video: before[index], index };
  }

  async restore(video: PlaylistVideo, index: number): Promise<void> {
    try {
      this.list.set(await this.store.add(this.riderId(), [video], index));
    } catch (error) {
      // Added again while the notice was up: it is in the playlist, which is what was asked.
      if (!(error instanceof PlaylistError && error.code === 'duplicate')) throw error;
    }
  }

  async move(id: string, to: number): Promise<void> {
    this.list.set(await this.store.move(this.riderId(), id, to));
  }

  private riderId(): string {
    const rider = this.riders.current();
    if (!rider) throw new PlaylistError('no-rider');
    return rider.id;
  }

  /** The video's title, or none when YouTube could not be reached; a refusal by YouTube stands. */
  private async describe(id: string): Promise<VideoDetails> {
    try {
      return await this.metadata.describe(id);
    } catch (error) {
      if (error instanceof PlaylistError) throw error;
      return { title: null, channel: null };
    }
  }

  /** Asks for the titles the playlist does not have, one at a time, and keeps each. */
  private async askForTitles(): Promise<void> {
    const riderId = this.riderId();
    for (const video of this.list() ?? []) {
      if (video.title !== null) continue;
      let details: VideoDetails;
      try {
        details = await this.metadata.describe(video.id);
      } catch (error) {
        // Not reachable: the rest would fail the same way. A video YouTube refuses stays.
        if (error instanceof PlaylistError) continue;
        return;
      }
      if (details.title === null) continue;
      try {
        const list = await this.store.describe(riderId, video.id, details);
        if (this.riders.current()?.id === riderId) this.list.set(list);
      } catch {
        return;
      }
    }
  }
}
