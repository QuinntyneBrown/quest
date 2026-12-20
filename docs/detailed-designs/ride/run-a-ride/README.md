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

- **`RideEngineContract`** (`@quest/api`, token `RIDE_ENGINE`) and **`RideEngine`**
  (`domain/engine/`) — provided by the `RideFlow` component through `provideRideEngine()`, so its
  state goes, and its timer is released, when the rider leaves the flow. It holds the state, the
  elapsed second, the current `TimelineEntry`, the timeline's entries and the ride's length as
  signals, and ticks once a second on the `Clock`. `segmentStarted` and `second` are
  observables. `TimelineEntry` lives in `@quest/api`, since the contract speaks of it.
- **`start(route)`** — requires `ble` to be `connected` and the engine to be `ready`; otherwise
  it refuses with a `RideEngineError` whose `code` is `not-connected` or `already-started`. It
  sets the clock to 0 and emits `segmentStarted` for the first entry. Opening the record
  (record-a-ride) and the scenery join it with their slices.
- **Each tick** — while `running` it completes one second: it advances the elapsed second and
  emits `second` with that count and the entry the second was ridden in, then, when the second
  crosses an entry's start, emits `segmentStarted` for the new entry. So a ride of N seconds
  emits N seconds, and the last second of a segment is reported before the next segment starts.
  After the last entry it sets the state to `finished` and stops its timer.
- **`pause()`** and **`resume()`** — stop and restart the ticks; the elapsed second and the
  position in the current segment are kept, so both continue from where they stopped. The timer
  is held only while the ride is running.
- **`end()`** — ends the ride early: it stops the ticks and sets the state to `ended-early`.
  Releasing the bike (send-target-resistance), closing the record with `endedEarly` and routing
  to the summary join it with their slices.
- **`RidePage`** (`quest`, `/routes/:id/ride/riding`) — the cockpit. Its pause button
  (`.btn-round`, `BtnRound`) and the Space key call `pause()` at once and then open
  **`PauseDialog`**, a `RideSheet` over a veil, showing where the ride stopped (segment and time
  left, lap, ride time) with Resume and End ride. Leaving the sheet any way but End ride, Escape
  included, resumes the ride, and focus returns to the pause button. Space pauses from anywhere
  but a control that Space itself works. End ride opens **`EndRideDialog`**, which asks first:
  Keep riding resumes the ride, End ride calls `end()`. The screen then says "Ride ended early"
  with the way back to the routes, until the ride summary exists. Keeping the ride as recorded,
  and the dialog's busy and failed states, join with the recording slices.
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

## Leaving a running ride (L2-011 AC4)

The riding route rejects navigation away during an active ride. Back while running
pauses the clock and opens the existing End ride dialog. Keep riding resumes it.
Confirmation follows the same resistance release, save and summary path as Pause.
A paused or reconnecting ride already has a dialog and needs no second one.
