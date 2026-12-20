# YouTube playlist

## Overview

Each rider keeps a playlist of YouTube videos that plays during their rides (pip-player). They
manage it on a screen of its own, before or between rides, with no bike needed: add a video or a
whole YouTube playlist by pasting its address, remove a video, and move one up or down.

**video ID** — YouTube's 11-character identifier of a video: letters, digits, `-` and `_`

**playlist address** — YouTube address with a `list` parameter naming a YouTube playlist

The playlist is the rider's own and is kept on the device. Titles and thumbnails come from
YouTube, so adding needs a network; the list itself does not.

## Description

- **`parseYouTubeAddress(text)`** (`@quest/domain/playlist`) — pure: accepts `youtube.com/watch?v=`,
  `youtu.be/`, `youtube.com/shorts/`, `/embed/`, `/live/` and `youtube-nocookie.com/embed/`
  addresses, with or without `https://` and `www.`, and `list=` playlists. It returns
  `{ kind: 'video', id }` or `{ kind: 'playlist', listId }`; an address with a video in it is
  that video even when it names a playlist too. It refuses with a `PlaylistError` whose `code`
  is `empty`, `not-youtube`, or `bad-id` when the ID is not 11 characters of `[A-Za-z0-9_-]`.
- **`YouTubeMetadata`** (`@quest/domain/playlist`; contract `VideoMetadata`, token
  `VIDEO_METADATA`) — fetches a video's title and channel from YouTube's oEmbed endpoint, which
  needs no key and answers a browser on another origin. The request carries no cookies and no
  referrer and gives up after 8 s. 404 and 400 refuse the video as `not-found`, 401 and 403 as
  `private`; any other failure means YouTube could not be reached. A playlist's videos come
  from `<TO SUPPLY>`: YouTube offers no keyless listing, so the source for expanding a playlist
  address is an open question for the slice that adds a whole playlist (#66). Until then a
  playlist's address is refused with `playlist`.
- **`PlaylistStore`** (`@quest/api`, token `PLAYLIST_STORE`) and **`IndexedDbPlaylistStore`**
  (`@quest/domain/playlist`) — one ordered list per rider, one record in the `playlists` store:
  `list(riderId)`, `add(riderId, videos, at?)`, `remove(riderId, id)`, `move(riderId, id, to)`
  and `describe(riderId, id, details)`. Each change reads the list and writes it back in one
  transaction. A video is in a playlist once (`duplicate`), and a playlist holds 200 (`full`).
- **`PlaylistEditor`** (`@quest/domain/playlist`; contract `PlaylistEditorContract`, token
  `PLAYLIST_EDITOR`) — the current rider's playlist as the screen edits it: every change is
  written first and shown from what was written. A video YouTube could not be asked about is
  added without its title, and the title is asked for the next time the playlist is read.
- **`PlaylistPage`** (`quest`, route `/playlist`, with its providers in `playlist.routes.ts` so
  its code loads with it) — the add field with its button, the list of video rows with a drag
  handle (CDK drag and drop) and move up, move down and remove buttons, the loading, empty and
  failed states, and the notice that titles need the internet. It needs no bike and never asks
  for one. Focus follows a moved video, and a move is said in a polite live region.
- **`VideoRow`**, **`VideoRowSkeleton`** (`@quest/components`, mock `.video-row`) and
  **`Toast`** (`@quest/components`, mock `playlist-toast`) — added, removed with Undo, and
  could not be saved, in a polite live region. A passing toast leaves after 8 s; a pointer over
  it or focus inside it holds it.
- **Text only** — titles and channel names are bound with interpolation, never `innerHTML`.
- **Not in the mock's words yet** — the field says "Paste a YouTube video link" until #66 adds
  playlists, and a row shows no length: oEmbed gives none.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Playlist** (page, `/playlist`): [`default`](../../../mocks/pages/playlist/default.html), [`loading`](../../../mocks/pages/playlist/loading.html), [`empty`](../../../mocks/pages/playlist/empty.html), [`error`](../../../mocks/pages/playlist/error.html), [`invalid`](../../../mocks/pages/playlist/invalid.html), [`invalid-video`](../../../mocks/pages/playlist/invalid-video.html), [`submitting`](../../../mocks/pages/playlist/submitting.html), [`long`](../../../mocks/pages/playlist/long.html), [`offline`](../../../mocks/pages/playlist/offline.html), [`reorder`](../../../mocks/pages/playlist/reorder.html), [`edge`](../../../mocks/pages/playlist/edge.html). `invalid` and `invalid-video` are refusals; `reorder` shows moving a row; `offline` adds no titles.
- **Playlist toast** (notification): [`info`](../../../mocks/notifications/playlist-toast/info.html), [`success`](../../../mocks/notifications/playlist-toast/success.html), [`warning`](../../../mocks/notifications/playlist-toast/warning.html), [`danger`](../../../mocks/notifications/playlist-toast/danger.html), [`stacked`](../../../mocks/notifications/playlist-toast/stacked.html).

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-022` | `L1-010` | **YouTube playlist.**<br>Each rider (L2-030) defines their own playlist of YouTube videos, kept on the device. A ride plays the current rider's playlist. The rider manages it on a playlist screen of its own: they see it, add to it, remove from it and reorder it there, before or between rides. The screen works with no bike connected.<br>1. Given a current rider, when they open the playlist screen, then it lists their own playlist in order, with each video's title, and says so when it is empty. This works whether or not a bike is connected, and opening it never asks for one.<br>2. Given the playlist screen, when the rider adds a YouTube video address or a YouTube playlist address, then the video or the playlist's videos are added in order.<br>3. Given an address that is not a YouTube address, or whose video ID is not 11 characters of letters, digits, `-` or `_`, when the rider adds it, then it is refused with a message and nothing is added.<br>4. Given the playlist, when the rider removes or reorders a video, then the change is kept on the device.<br>5. Given a video title, when Quest shows it, then it is shown as text and never as HTML. |

## Diagrams

### System context

The playlist is kept by Quest; YouTube supplies the titles.

![C4 system context: youtube playlist](diagrams/c4-context.png)

### Containers

The list lives in IndexedDB through `@quest/domain`; only the title lookup goes to YouTube.

![C4 container view: youtube playlist](diagrams/c4-container.png)

### Components

A pure parser decides what an address is before any request; the store keeps one ordered list per rider.

![C4 component view: youtube playlist](diagrams/c4-component.png)

### Class structure

Refusals carry a code; the video ID is validated before it is stored.

![Class diagram: youtube playlist](diagrams/class-structure.png)

### Behaviour — add a video to the playlist

The address is parsed first; a bad one is refused and nothing is added. A good one is titled, appended in order and kept on the device (L2-022).

![Sequence diagram: add a video to the playlist](diagrams/sequence-add.png)

## Import (ADR 0006)

The page supplies a lazy list lookup to the editor. The editor preserves first
occurrences in order, skips existing IDs and checks capacity before requesting
titles. It writes the entire batch once for the original rider. A failed
lookup leaves the list unchanged.
