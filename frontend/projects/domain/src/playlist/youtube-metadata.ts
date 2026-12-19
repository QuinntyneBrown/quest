import { PlaylistError, type VideoDetails, type VideoMetadata } from '@quest/api';

/** What a request to YouTube answers with. */
export interface YouTubeResponse {
  readonly ok: boolean;
  readonly status: number;
  json(): Promise<unknown>;
}

/** Asks an address for its answer. */
export type FetchYouTube = (url: string) => Promise<YouTubeResponse>;

/** How long YouTube has to answer, in milliseconds. */
const PATIENCE_MS = 8000;
/** The longest title or channel name kept, in characters. */
const MAX_TEXT = 200;

/** Sends nothing about the rider with the request: no cookies and no referrer. */
const fetchYouTube: FetchYouTube = (url) =>
  fetch(url, {
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(PATIENCE_MS),
  });

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, MAX_TEXT) : null;

/**
 * A video's title and its channel's name, from YouTube's oEmbed endpoint, which needs no key.
 * What it gives is data and is kept as text.
 */
export class YouTubeMetadata implements VideoMetadata {
  constructor(private readonly fetchJson: FetchYouTube = fetchYouTube) {}

  async describe(id: string): Promise<VideoDetails> {
    const about = 'https://www.youtube.com/watch?v=' + id;
    const response = await this.fetchJson(
      'https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(about),
    );
    if (response.status === 404 || response.status === 400) throw new PlaylistError('not-found');
    if (response.status === 401 || response.status === 403) throw new PlaylistError('private');
    if (!response.ok) throw new Error('YouTube answered ' + response.status);
    const body = (await response.json()) as { title?: unknown; author_name?: unknown } | null;
    return { title: text(body?.title), channel: text(body?.author_name) };
  }
}
