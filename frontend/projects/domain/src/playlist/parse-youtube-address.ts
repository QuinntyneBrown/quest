import { PlaylistError } from '@quest/api';

/** What a YouTube address names: one video, or a playlist. */
export type YouTubeAddress =
  | { readonly kind: 'video'; readonly id: string }
  | { readonly kind: 'playlist'; readonly listId: string };

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const LIST_ID = /^[A-Za-z0-9_-]{2,64}$/;
/** The paths that hold a video's ID as their second part. */
const ID_PATHS = new Set(['shorts', 'embed', 'live', 'v']);

function parseUrl(text: string): URL | null {
  for (const candidate of [text, 'https://' + text]) {
    try {
      const url = new URL(candidate);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url;
    } catch {
      // Not an address as written; it is tried once more with a scheme.
    }
  }
  return null;
}

/**
 * Reads the address of a YouTube video or playlist as a rider pastes it: `youtube.com/watch`,
 * `youtu.be/`, `youtube.com/shorts/`, `/embed/`, `/live/` and `youtube-nocookie.com/embed/`,
 * with or without `https://` and `www.`. An address with a video in it is that video, even
 * when it names a playlist too. It refuses with `empty`, `not-youtube`, or `bad-id` when the
 * video's ID is not 11 characters of letters, digits, `-` and `_`.
 */
export function parseYouTubeAddress(text: string): YouTubeAddress {
  const trimmed = text.trim();
  if (!trimmed) throw new PlaylistError('empty');
  const url = /\s/.test(trimmed) ? null : parseUrl(trimmed);
  if (!url) throw new PlaylistError('not-youtube');
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  const parts = url.pathname.split('/').filter(Boolean);

  let id: string | null = null;
  if (host === 'youtu.be') id = parts[0] ?? '';
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (parts[0] === 'watch') id = url.searchParams.get('v');
    else if (ID_PATHS.has(parts[0]) && parts[1] !== 'videoseries') id = parts[1] ?? '';
  } else throw new PlaylistError('not-youtube');

  if (id !== null && VIDEO_ID.test(id)) return { kind: 'video', id };
  const listId = url.searchParams.get('list');
  if (!id && listId && LIST_ID.test(listId)) return { kind: 'playlist', listId };
  throw new PlaylistError('bad-id');
}

/** The address of a video on YouTube, as text to show: no scheme. */
export function videoAddress(id: string): string {
  return 'www.youtube.com/watch?v=' + id;
}

/** The address of a video's small picture on YouTube. */
export function videoThumbnail(id: string): string {
  return `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
}
