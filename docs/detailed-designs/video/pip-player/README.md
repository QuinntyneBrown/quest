# Picture-in-picture player

## Overview

During a ride a small YouTube player plays the rider's playlist in a corner of the ride screen. It
never hides the target resistance, the segment or ahead or behind, and nothing the rider does to
it affects the ride. Without a network, or with an empty playlist, the ride runs as normal without
the player.

**player** — `youtube-nocookie.com` embed in an iframe, in a panel of the cockpit with its own
controls

**corner** — free area of the cockpit the player may occupy: the bottom row by default, the top
right when moved

The player is the only part of Quest that talks to another origin during a ride, and only to
YouTube's. L2-029 AC2 is designed here because the player is the reason the content security
policy allows YouTube at all; app-shell sets the policy.

## Description

- **`PipPlayer`** (`@quest/video`, selector `qs-pip-player`, mock block `.pip`) — loaded with
  a dynamic import after render (ADR 0006) by `RidePage` only when the playlist is not empty and `navigator.onLine` is
  true. It renders the iframe, a progress bar, the title as text and the controls: previous,
  play or pause, next, mute, larger or smaller, and hide. Each is a 44 × 44 px button.
- **`YouTubeEmbedBridge`** (`@quest/video`) — builds the embed URL on
  `https://www.youtube-nocookie.com/embed/<id>?enablejsapi=1&playsinline=1` and drives it with
  `postMessage` commands (`playVideo`, `pauseVideo`, `mute`), reading state events from the
  iframe. No YouTube script is loaded into Quest's page.
- **`PlayerQueue`** (`@quest/video`) — the current index into the rider's playlist; on the
  `ended` event it moves to the next video and, after the last, shows the `playlist-end` state.
- **Placement** — the player sits in the cockpit's bottom row or, moved, in the top-right corner
  (mock `.pip-corner-top`). The grip accepts a vertical drag or a button press to switch corners. Hidden, it leaves a Video chip. Larger widens it to 28 rem. None of
  the positions overlaps the resistance, segment or race panels.
- **Isolation** — the player has no reference to `RideEngine` or `BikeLink`; its outputs go to its
  own state only.
- **Offline** — with no network at start, `RidePage` shows the `ride-note` "Videos need a
  network. Your ride goes on." and loads no player.
- **Release** — on destroy the component removes its `message` listener through `DestroyRef`,
  sets the iframe's `src` to `about:blank` and removes it.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **The ride** (page, `/ride`): [`default`](../../../mocks/pages/ride/default.html), [`loading`](../../../mocks/pages/ride/loading.html), [`empty`](../../../mocks/pages/ride/empty.html), [`error`](../../../mocks/pages/ride/error.html), [`warm-up`](../../../mocks/pages/ride/warm-up.html), [`cue-work`](../../../mocks/pages/ride/cue-work.html), [`cue-recover`](../../../mocks/pages/ride/cue-recover.html), [`cue-warm-up`](../../../mocks/pages/ride/cue-warm-up.html), [`cue-cool-down`](../../../mocks/pages/ride/cue-cool-down.html), [`behind`](../../../mocks/pages/ride/behind.html), [`recovery`](../../../mocks/pages/ride/recovery.html), [`cool-down`](../../../mocks/pages/ride/cool-down.html), [`countdown`](../../../mocks/pages/ride/countdown.html), [`intensity-change`](../../../mocks/pages/ride/intensity-change.html), [`intensity-recovery`](../../../mocks/pages/ride/intensity-recovery.html), [`intensity-max`](../../../mocks/pages/ride/intensity-max.html), [`no-best`](../../../mocks/pages/ride/no-best.html), [`player-moved`](../../../mocks/pages/ride/player-moved.html), [`player-large`](../../../mocks/pages/ride/player-large.html), [`player-hidden`](../../../mocks/pages/ride/player-hidden.html), [`playlist-end`](../../../mocks/pages/ride/playlist-end.html), [`offline`](../../../mocks/pages/ride/offline.html), [`final`](../../../mocks/pages/ride/final.html), [`finishing`](../../../mocks/pages/ride/finishing.html). `player-moved`, `player-large`, `player-hidden`, `playlist-end` and `offline` are the player's states.
- **Ride setup** (page, `/routes/:id/ride`): [`default`](../../../mocks/pages/setup/default.html), [`disconnected`](../../../mocks/pages/setup/disconnected.html), [`connecting`](../../../mocks/pages/setup/connecting.html), [`loading`](../../../mocks/pages/setup/loading.html), [`error`](../../../mocks/pages/setup/error.html), [`offline`](../../../mocks/pages/setup/offline.html), [`empty-playlist`](../../../mocks/pages/setup/empty-playlist.html), [`unsupported`](../../../mocks/pages/setup/unsupported.html). `empty-playlist` and `offline` say what the ride will do.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-023` | `L1-010` | **Picture-in-picture player during the ride.**<br>1. Given a playlist and a network, when a ride starts, then a small YouTube player is shown over a corner of the ride screen, playing the playlist in order, without hiding the resistance, the segment, or ahead or behind.<br>2. Given the player, when the rider hides, shows, pauses, skips or moves it, then the ride is not affected, and each control works by touch and by keyboard.<br>3. Given no network or an empty playlist, when a ride starts, then the ride runs as normal without the player, and says the player needs a network if the playlist is not empty.<br>4. Given the player, when it is created, then it is embedded from `youtube-nocookie.com` only, is loaded lazily, and is removed with its listeners when the ride screen is left. |
| `L2-029` | `L1-005` | **No data leaves the device.**<br>1. Given any ride, when it is recorded and saved, then no ride data is sent over the network.<br>2. Given the app, when it requests anything, then the only origins outside its own are YouTube's, and only for the player of L2-023; a content security policy allows no other. |

## Diagrams

### System context

During a ride Quest embeds YouTube's player; it is the only outside system the ride touches.

![C4 system context: picture-in-picture player](diagrams/c4-context.png)

### Containers

`@quest/video` is a lazy library; the page defers it and the player embeds YouTube in an iframe.

![C4 container view: picture-in-picture player](diagrams/c4-container.png)

### Components

The player depends on the playlist only. It drives the iframe through a bridge and never reaches the engine or the bike.

![C4 component view: picture-in-picture player](diagrams/c4-component.png)

### Class structure

The player owns its bridge and queue; both go when the ride screen is left.

![Class diagram: picture-in-picture player](diagrams/class-structure.png)

### Behaviour — play the playlist during a ride

With a network and a playlist the player loads lazily from `youtube-nocookie.com` and plays in order; without them the ride runs without it, and leaving the ride removes it (L2-023, L2-029 AC2).

![Sequence diagram: play the playlist during a ride](diagrams/sequence-play.png)
