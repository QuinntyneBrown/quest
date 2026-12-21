# Mocks

The mocks are the design and the source of truth for the UI: every screen and dialog in every
state, as static HTML, written with the `writing-html-mocks` skill. `manifest.json` lists them.
The requirements, ADRs, detailed designs and code follow the mocks (`AGENTS.md`, *Design*).

Layout, once the first mock is drawn: `index.html` (the gallery), `manifest.json`, `pages/`,
`dialogs/` and `assets/`.

A study in progress has a folder of its own beside those (`ride/` is the first). Quest's mocks set its own visual direction; they are not Telo Ride's
(`AGENTS.md`, *Beautiful and state of the art*).

[`ui-behaviour.txt`](ui-behaviour.txt) is the plain-text brief sent to Magic Patterns: every
screen, how it behaves and the states to draw, from the requirements in `docs/specs/`. Where it
and the requirements differ, the requirements win.

## Coverage

<!-- coverage:start -->

Legend: ✅ mock exists · ➖ not applicable (reason in manifest) · ❌ missing

### Pages

| Screen | default | loading | empty | error | long | edge | new-rider | fullscreen | no-fullscreen | not-ridden | first-place | disconnected | connecting | offline | empty-playlist | unsupported | invalid | invalid-video | submitting | reorder | warm-up | cue-work | cue-recover | cue-warm-up | cue-cool-down | behind | recovery | cool-down | countdown | intensity-change | intensity-recovery | intensity-max | no-best | player-moved | player-large | player-hidden | playlist-end | final | finishing | map | map-phone | new-best | moved-up | first-ride | ended-early | read-only | no-results | Requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Who's riding (`riders`) | [✅](pages/riders/default.html) | [✅](pages/riders/loading.html) | [✅](pages/riders/empty.html) | [✅](pages/riders/error.html) | [✅](pages/riders/long.html) | [✅](pages/riders/edge.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-030`, `L2-018`, `L2-026`, `L2-027` |
| Routes (`home`) | [✅](pages/home/default.html) | [✅](pages/home/loading.html) | ➖ | [✅](pages/home/error.html) |  |  | [✅](pages/home/new-rider.html) | [✅](pages/home/fullscreen.html) | [✅](pages/home/no-fullscreen.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-006`, `L2-015`, `L2-030`, `L2-031`, `L2-026`, `L2-036`, `L2-038` |
| Route details (`route`) | [✅](pages/route/default.html) | [✅](pages/route/loading.html) | [✅](pages/route/empty.html) | [✅](pages/route/error.html) | [✅](pages/route/long.html) |  |  |  |  | [✅](pages/route/not-ridden.html) | [✅](pages/route/first-place.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-004`, `L2-005`, `L2-006`, `L2-015`, `L2-017`, `L2-031` |
| Ride setup (`setup`) | [✅](pages/setup/default.html) | [✅](pages/setup/loading.html) | ➖ | [✅](pages/setup/error.html) |  |  |  |  |  |  |  | [✅](pages/setup/disconnected.html) | [✅](pages/setup/connecting.html) | [✅](pages/setup/offline.html) | [✅](pages/setup/empty-playlist.html) | [✅](pages/setup/unsupported.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-001`, `L2-007`, `L2-011`, `L2-018`, `L2-022`, `L2-023`, `L2-039` |
| Choose a scenery (`scenery`) | [✅](pages/scenery/default.html) | [✅](pages/scenery/loading.html) | ➖ | [✅](pages/scenery/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-007`, `L2-008` |
| Choose your look (`look`) | [✅](pages/look/default.html) | [✅](pages/look/loading.html) | ➖ | [✅](pages/look/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-018` |
| Playlist (`playlist`) | [✅](pages/playlist/default.html) | [✅](pages/playlist/loading.html) | [✅](pages/playlist/empty.html) | [✅](pages/playlist/error.html) | [✅](pages/playlist/long.html) | [✅](pages/playlist/edge.html) |  |  |  |  |  |  |  | [✅](pages/playlist/offline.html) |  |  | [✅](pages/playlist/invalid.html) | [✅](pages/playlist/invalid-video.html) | [✅](pages/playlist/submitting.html) | [✅](pages/playlist/reorder.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-022`, `L2-030` |
| The ride (`ride`) | [✅](pages/ride/default.html) | [✅](pages/ride/loading.html) | [✅](pages/ride/empty.html) | [✅](pages/ride/error.html) |  |  |  | [✅](pages/ride/fullscreen.html) | [✅](pages/ride/no-fullscreen.html) |  |  |  |  | [✅](pages/ride/offline.html) |  |  |  |  |  |  | [✅](pages/ride/warm-up.html) | [✅](pages/ride/cue-work.html) | [✅](pages/ride/cue-recover.html) | [✅](pages/ride/cue-warm-up.html) | [✅](pages/ride/cue-cool-down.html) | [✅](pages/ride/behind.html) | [✅](pages/ride/recovery.html) | [✅](pages/ride/cool-down.html) | [✅](pages/ride/countdown.html) | [✅](pages/ride/intensity-change.html) | [✅](pages/ride/intensity-recovery.html) | [✅](pages/ride/intensity-max.html) | [✅](pages/ride/no-best.html) | [✅](pages/ride/player-moved.html) | [✅](pages/ride/player-large.html) | [✅](pages/ride/player-hidden.html) | [✅](pages/ride/playlist-end.html) | [✅](pages/ride/final.html) | [✅](pages/ride/finishing.html) | [✅](pages/ride/map.html) | [✅](pages/ride/map-phone.html) |  |  |  |  |  |  | `L2-005`, `L2-008`, `L2-009`, `L2-011`, `L2-012`, `L2-016`, `L2-019`, `L2-020`, `L2-023`, `L2-024`, `L2-026`, `L2-032`, `L2-033`, `L2-038` |
| Ride summary (`summary`) | [✅](pages/summary/default.html) | [✅](pages/summary/loading.html) | ➖ | [✅](pages/summary/error.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/summary/new-best.html) | [✅](pages/summary/moved-up.html) | [✅](pages/summary/first-ride.html) | [✅](pages/summary/ended-early.html) | [✅](pages/summary/read-only.html) |  | `L2-013`, `L2-014`, `L2-015`, `L2-025`, `L2-031` |
| Ride history (`history`) | [✅](pages/history/default.html) | [✅](pages/history/loading.html) | [✅](pages/history/empty.html) | [✅](pages/history/error.html) | [✅](pages/history/long.html) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | [✅](pages/history/no-results.html) | `L2-014`, `L2-015`, `L2-030` |
| Unsupported browser (`unsupported`) | [✅](pages/unsupported/default.html) | ➖ | ➖ | ➖ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-001`, `L2-022` |
| Not found (`not-found`) | [✅](pages/not-found/default.html) | ➖ | ➖ | ➖ |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | `L2-006` |

### Dialogs

| Screen | default | busy | invalid | duplicate | too-long | picker | success | cancelled | failed | disconnect | Requirements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Add a rider (`add-rider`) | [✅](dialogs/add-rider/default.html) | [✅](dialogs/add-rider/busy.html) | [✅](dialogs/add-rider/invalid.html) | [✅](dialogs/add-rider/duplicate.html) | [✅](dialogs/add-rider/too-long.html) |  |  |  |  |  | `L2-030` |
| Connect your bike (`connect-bike`) | [✅](dialogs/connect-bike/default.html) | [✅](dialogs/connect-bike/busy.html) | ➖ |  |  | [✅](dialogs/connect-bike/picker.html) | [✅](dialogs/connect-bike/success.html) | [✅](dialogs/connect-bike/cancelled.html) | [✅](dialogs/connect-bike/failed.html) |  | `L2-001` |
| Paused (`pause`) | [✅](dialogs/pause/default.html) | ➖ | ➖ |  |  |  |  |  |  |  | `L2-010`, `L2-011`, `L2-039` |
| Full map (`full-map`) | [✅](dialogs/full-map/default.html) | ➖ | ➖ |  |  |  |  |  |  |  | `L2-034` |
| Reconnecting to the bike (`reconnect`) | [✅](dialogs/reconnect/default.html) | [✅](dialogs/reconnect/busy.html) | ➖ |  |  |  | [✅](dialogs/reconnect/success.html) |  | [✅](dialogs/reconnect/failed.html) |  | `L2-003` |
| End ride early (`end-ride`) | [✅](dialogs/end-ride/default.html) | [✅](dialogs/end-ride/busy.html) | ➖ |  |  |  |  |  | [✅](dialogs/end-ride/failed.html) | [✅](dialogs/end-ride/disconnect.html) | `L2-011`, `L2-014`, `L2-015`, `L2-039` |

### Notifications

| Screen | info | success | warning | danger | stacked | Requirements |
|---|---|---|---|---|---|---|
| Playlist toast (`playlist-toast`) | [✅](notifications/playlist-toast/info.html) | [✅](notifications/playlist-toast/success.html) | [✅](notifications/playlist-toast/warning.html) | [✅](notifications/playlist-toast/danger.html) | [✅](notifications/playlist-toast/stacked.html) | `L2-022` |
| Ride notice (`ride-notice`) | [✅](notifications/ride-notice/info.html) | [✅](notifications/ride-notice/success.html) | [✅](notifications/ride-notice/warning.html) | [✅](notifications/ride-notice/danger.html) |  | `L2-003`, `L2-009`, `L2-014`, `L2-023` |

<!-- coverage:end -->
