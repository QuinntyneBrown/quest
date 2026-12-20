import { InjectionToken, type Signal } from '@angular/core';

/** A video in a rider's playlist. */
export interface PlaylistVideo {
  /** The video's YouTube ID: 11 characters of letters, digits, `-` and `_`. */
  readonly id: string;
  /** The video's title, from YouTube; `null` until it is known. It is data: render it as text. */
  readonly title: string | null;
  /** The name of the video's channel, from YouTube; `null` until it is known. Text, as the title. */
  readonly channel: string | null;
}

/** A video's title and its channel's name, as YouTube gives them. */
export type VideoDetails = Pick<PlaylistVideo, 'title' | 'channel'>;

/**
 * Why a video was refused. `empty`: no address was given. `not-youtube`: the address is not
 * YouTube's. `bad-id`: it holds no video ID of 11 characters. `playlist`: it is a playlist's
 * address. `not-found`: YouTube has no such video. `private`: YouTube will not show it outside
 * YouTube. `duplicate`: it is in the playlist already. `full`: the playlist holds as many as it
 * can. `no-rider`: nobody is riding.
 */
export type PlaylistErrorCode =
  | 'empty'
  | 'not-youtube'
  | 'bad-id'
  | 'playlist'
  | 'not-found'
  | 'private'
  | 'duplicate'
  | 'full'
  | 'no-rider';

/** A refusal by the playlist. A screen branches on `code`. */
export class PlaylistError extends Error {
  constructor(readonly code: PlaylistErrorCode) {
    super('The playlist refused: ' + code);
    this.name = 'PlaylistError';
  }
}

/** Each rider's playlist on the device: one ordered list of videos per rider. */
export interface PlaylistStore {
  /** The rider's videos, in play order. */
  list(riderId: string): Promise<PlaylistVideo[]>;
  /**
   * Adds videos at the end, or at `at`, and gives the new list. It refuses one that is in the
   * list already, and refuses to grow past what a playlist holds.
   */
  add(riderId: string, videos: readonly PlaylistVideo[], at?: number): Promise<PlaylistVideo[]>;
  /** Removes a video and gives the new list. */
  remove(riderId: string, id: string): Promise<PlaylistVideo[]>;
  /** Moves a video to the place `to`, counted from 0, and gives the new list. */
  move(riderId: string, id: string, to: number): Promise<PlaylistVideo[]>;
  /** Keeps a video's title and channel once they are known, and gives the new list. */
  describe(riderId: string, id: string, details: VideoDetails): Promise<PlaylistVideo[]>;
}

export const PLAYLIST_STORE = new InjectionToken<PlaylistStore>('PLAYLIST_STORE');

/** Where a video's title comes from. */
export interface VideoMetadata {
  /**
   * The video's title and channel. It refuses with `not-found` or `private` when YouTube says
   * so, and fails with any other error when YouTube could not be reached.
   */
  describe(id: string): Promise<VideoDetails>;
}

export const VIDEO_METADATA = new InjectionToken<VideoMetadata>('VIDEO_METADATA');

/** The current rider's playlist as its screen edits it. Every change is kept at once. */
export interface PlaylistEditorContract {
  /** The videos in play order; `null` while they are read, or when they could not be. */
  readonly videos: Signal<readonly PlaylistVideo[] | null>;
  /** Whether the playlist could not be read. */
  readonly failed: Signal<boolean>;
  /** Reads the playlist, then asks for the titles it does not have yet. */
  load(): Promise<void>;
  /** Adds the video at an address to the end. It refuses with a `PlaylistError`. */
  add(address: string, lookup?: (list: string) => Promise<string[]>): Promise<PlaylistVideo>;
  /** Removes a video, and says where it was so that it can be put back. */
  remove(id: string): Promise<{ readonly video: PlaylistVideo; readonly index: number }>;
  /** Puts a removed video back where it was. */
  restore(video: PlaylistVideo, index: number): Promise<void>;
  /** Moves a video to the place `to`, counted from 0. */
  move(id: string, to: number): Promise<void>;
}

export const PLAYLIST_EDITOR = new InjectionToken<PlaylistEditorContract>('PLAYLIST_EDITOR');
