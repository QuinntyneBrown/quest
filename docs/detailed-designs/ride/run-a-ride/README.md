# Start, pause and end a ride

## Overview

A ride is one run of a route on the bike: a clock from 0:00, the route's timeline stepping
segment by segment, and a record written as it goes. This feature covers the ride's life cycle:
start, pause, resume and end, either at the end of the route or early at the rider's request.

**ride clock** — elapsed seconds of riding; it stops while the ride is paused or reconnecting

**ride state** — `ready`, `running`, `paused`, `reconnecting`, `finished` or `ended-early`

**ended early** — mark on a ride the rider ended before its last segment, or that was cut short by
a reload or a close; such a ride is kept but can never be a best (personal-best)

The ride engine is the centre of the ride subsystem. It decides what second it is and which
segment runs; the resistance controller (send-target-resistance), the recorder (record-a-ride),
the race tracker (ahead-or-behind) and the ride screen (ride-screen) all follow its ticks.

## Description

- **`RideEngine`** (`domain/engine/`, token `RIDE_ENGINE`) — provided on the lazy ride route, so
  its state goes when the rider leaves. It holds the `RouteTimeline`, the state and the elapsed
  second as signals, and ticks once a second on the `Clock`.
- **`start(route, scenery, rider)`** — requires `ble` to be `connected`. It sets the clock to 0,
  opens the record (record-a-ride) and emits `segmentStarted` for the first entry.
- **`tick()`** — while `running` it advances the elapsed second, emits `second` with the current
  entry, and emits `segmentStarted` when the second crosses an entry's start. After the last
  entry it finishes the ride.
- **`pause()`** and **`resume()`** — stop and restart the ticks; the elapsed second and the
  position in the current segment are kept, so both continue from where they stopped.
- **`end({ early })`** — stops the ticks, releases the bike (send-target-resistance), closes the
  record with `endedEarly` and routes to the summary.
- **`RidePage`** (`quest`, route `/ride`) — the cockpit. Its pause button (`.btn-round`) and the
  Space key call `pause()` and open **`PauseDialog`** (Resume, End ride). End ride opens
  **`EndRideDialog`**, which confirms before `end({ early: true })`.
- **Start** — `RideSetupPage`'s Start ride button is disabled, with the reason as text, until
  `ble` is connected, as the setup mock shows.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Ride setup** (page, `/routes/:id/ride`): [`default`](../../../mocks/pages/setup/default.html), [`disconnected`](../../../mocks/pages/setup/disconnected.html), [`connecting`](../../../mocks/pages/setup/connecting.html), [`loading`](../../../mocks/pages/setup/loading.html), [`error`](../../../mocks/pages/setup/error.html), [`offline`](../../../mocks/pages/setup/offline.html), [`empty-playlist`](../../../mocks/pages/setup/empty-playlist.html), [`unsupported`](../../../mocks/pages/setup/unsupported.html). Start ride is enabled once `ble` is connected.
- **The ride** (page, `/ride`): [`default`](../../../mocks/pages/ride/default.html), [`loading`](../../../mocks/pages/ride/loading.html), [`empty`](../../../mocks/pages/ride/empty.html), [`error`](../../../mocks/pages/ride/error.html), [`warm-up`](../../../mocks/pages/ride/warm-up.html), [`cue-work`](../../../mocks/pages/ride/cue-work.html), [`cue-recover`](../../../mocks/pages/ride/cue-recover.html), [`cue-warm-up`](../../../mocks/pages/ride/cue-warm-up.html), [`cue-cool-down`](../../../mocks/pages/ride/cue-cool-down.html), [`behind`](../../../mocks/pages/ride/behind.html), [`recovery`](../../../mocks/pages/ride/recovery.html), [`cool-down`](../../../mocks/pages/ride/cool-down.html), [`countdown`](../../../mocks/pages/ride/countdown.html), [`intensity-change`](../../../mocks/pages/ride/intensity-change.html), [`intensity-recovery`](../../../mocks/pages/ride/intensity-recovery.html), [`intensity-max`](../../../mocks/pages/ride/intensity-max.html), [`no-best`](../../../mocks/pages/ride/no-best.html), [`player-moved`](../../../mocks/pages/ride/player-moved.html), [`player-large`](../../../mocks/pages/ride/player-large.html), [`player-hidden`](../../../mocks/pages/ride/player-hidden.html), [`playlist-end`](../../../mocks/pages/ride/playlist-end.html), [`offline`](../../../mocks/pages/ride/offline.html), [`final`](../../../mocks/pages/ride/final.html), [`finishing`](../../../mocks/pages/ride/finishing.html). `countdown` and `loading` lead into the first segment; `final` and `finishing` close the ride.
- **Paused** (dialog): [`default`](../../../mocks/dialogs/pause/default.html).
- **End ride early** (dialog): [`default`](../../../mocks/dialogs/end-ride/default.html), [`busy`](../../../mocks/dialogs/end-ride/busy.html), [`failed`](../../../mocks/dialogs/end-ride/failed.html). Ending early asks for confirmation; `failed` keeps the rider on the ride.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-011` | `L1-005` | **Start, pause and end a ride.**<br>1. Given a connected bike, a route and a scenery, when the rider starts the ride, then the ride clock starts at 0:00 and the first segment begins.<br>2. Given a ride in progress, when the rider pauses, then the clock and the segments stop, and when they resume, both continue from where they stopped.<br>3. Given a ride in progress, when the rider ends it early and confirms, then the ride is kept as recorded so far and marked as ended early. |

## Diagrams

### System context

The rider starts, pauses and ends rides in Quest, which drives the bike throughout.

![C4 system context: start, pause and end a ride](diagrams/c4-context.png)

### Containers

The engine lives in `@quest/domain`; the record goes to IndexedDB; the pages and dialogs are in `quest`.

![C4 container view: start, pause and end a ride](diagrams/c4-container.png)

### Components

Every page and dialog talks to the `RIDE_ENGINE` token; the controller and the recorder subscribe to the engine's events.

![C4 component view: start, pause and end a ride](diagrams/c4-component.png)

### Class structure

The engine is a state machine over `RideState`, ticking on the `Clock`, so unit tests drive it with the fake clock.

![Class diagram: start, pause and end a ride](diagrams/class-structure.png)

### Behaviour — start, pause, resume and end a ride

The clock starts at 0:00 with the first segment, stops and continues on pause and resume, and an early end is kept and marked (L2-011).

![Sequence diagram: start, pause, resume and end a ride](diagrams/sequence-life-cycle.png)
