# Send the target resistance

## Overview

Quest's reason to exist is that the bike's resistance follows the route without the rider
touching it. At the start of each segment Quest sends the segment's target resistance to the
bike with a set-resistance frame (`B1`). This feature covers when that frame is sent, how its
level is clamped to the bike's range, what the ride screen shows about it and when Quest stays
silent.

**target resistance** — level Quest asks the bike for: the segment's value, scaled by the
intensity (intensity-control) for a work segment

**resistance** — level the bike reports in its `D2` frames

**set-resistance frame** — `B1` frame carrying one resistance level

The feature joins the bike-link subsystem to the ride engine: the engine decides the target,
this slice puts it on the wire. Criterion 3 of L2-009, the ride screen's read-out, is drawn by the
ride-screen feature and listed here because the values come from this slice.

## Description

- **`ResistanceController`** (`domain/engine/`) — the only caller of
  `BikeLink.setTargetResistance`. It subscribes to the engine's `segmentStarted`, takes the
  target from `IntensityScale` for a work segment (intensity-control) and from the route
  otherwise, clamps it to `BikeLink.range` and sends it within the same tick, well inside the
  1-second limit. It also subscribes to the engine's `ended`, and `release()` then sends the
  range's `min` once, whether the ride finished or was ended early. A bike that has reported no
  range is taken to have 1 to 32. A write that fails is dropped: the link reports the drop, and
  the next segment start, or the reconnect, sends the target again. It is provided beside the
  engine by `provideRideEngine()` and disposed with the ride flow.
- **`clampToRange(level, range)`** (`domain/engine/`) — pure helper: `Math.min(max, Math.max(min,
  level))`.
- **`FrameEncoder.setResistance(level)`** (`domain/protocol/`) — builds the `B1` frame.
- **`RideEngine`** — emits `segmentStarted` only while running. While paused or ended it emits
  nothing, so the controller sends nothing. `ended` emits once, `finished` or `ended-early`.
- **Starting the ride** — Start ride on ride setup calls `RideEngine.start(route)` and goes to
  `/routes/:id/ride/riding`, the ride page, inside the ride flow so it shares the link and the
  engine. A ride lives only in memory, so that address opened without a ride under way leads
  back to ride setup.
- **`TargetReadout`** (`@quest/components`, mock block `.resistance`) — the target resistance
  large, the bike's resistance beside it, marked `data-settling` while the two differ.

The bike reports its resistance in `D2` frames about once a second. The ride screen shows that
value as reported; it never shows the target in its place.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **The ride** (page, `/ride`): [`default`](../../../mocks/pages/ride/default.html), [`loading`](../../../mocks/pages/ride/loading.html), [`empty`](../../../mocks/pages/ride/empty.html), [`error`](../../../mocks/pages/ride/error.html), [`warm-up`](../../../mocks/pages/ride/warm-up.html), [`cue-work`](../../../mocks/pages/ride/cue-work.html), [`cue-recover`](../../../mocks/pages/ride/cue-recover.html), [`cue-warm-up`](../../../mocks/pages/ride/cue-warm-up.html), [`cue-cool-down`](../../../mocks/pages/ride/cue-cool-down.html), [`behind`](../../../mocks/pages/ride/behind.html), [`recovery`](../../../mocks/pages/ride/recovery.html), [`cool-down`](../../../mocks/pages/ride/cool-down.html), [`countdown`](../../../mocks/pages/ride/countdown.html), [`intensity-change`](../../../mocks/pages/ride/intensity-change.html), [`intensity-recovery`](../../../mocks/pages/ride/intensity-recovery.html), [`intensity-max`](../../../mocks/pages/ride/intensity-max.html), [`no-best`](../../../mocks/pages/ride/no-best.html), [`player-moved`](../../../mocks/pages/ride/player-moved.html), [`player-large`](../../../mocks/pages/ride/player-large.html), [`player-hidden`](../../../mocks/pages/ride/player-hidden.html), [`playlist-end`](../../../mocks/pages/ride/playlist-end.html), [`offline`](../../../mocks/pages/ride/offline.html), [`final`](../../../mocks/pages/ride/final.html), [`finishing`](../../../mocks/pages/ride/finishing.html). `default` shows the target resistance and the bike's resistance side by side; `countdown` shows the next segment.
- **Paused** (dialog): [`default`](../../../mocks/dialogs/pause/default.html). While paused no set-resistance frame is sent.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-009` | `L1-004` | **Send the target resistance.**<br>1. Given a ride in progress, when a segment starts, then Quest sends a set-resistance frame for that segment's target resistance (after the intensity of L2-024 for a work segment) within 1 second.<br>2. Given a target resistance outside the bike's reported range, when Quest sends it, then it is clamped to the nearest end of that range.<br>3. Given a ride in progress, when the rider looks at the ride screen, then it shows the resistance the bike reports and the target resistance, the kind of the current segment, the time left in it, and the kind and target of the next one. |
| `L2-010` | `L1-004` | **Resistance only follows the route.**<br>1. Given a ride is paused or has ended, when time passes, then Quest sends no set-resistance frame.<br>2. Given a ride ends, when the last segment finishes, then Quest sets the bike to the lowest resistance of its range. |

## Diagrams

### System context

Quest sets the bike's resistance as the route runs.

![C4 system context: send the target resistance](diagrams/c4-context.png)

### Containers

The decision and the write both live in `@quest/domain`; `@quest/components` shows the result.

![C4 container view: send the target resistance](diagrams/c4-container.png)

### Components

`ResistanceController` is the single path from a segment start to a `B1` frame, so clamping and silence while paused hold everywhere.

![C4 component view: send the target resistance](diagrams/c4-component.png)

### Class structure

The controller depends on the `BikeLink` contract and the pure `IntensityScale`; the read-out is a presentation component with two inputs.

![Class diagram: send the target resistance](diagrams/class-structure.png)

### Behaviour — send the target at a segment start

Each segment start produces one clamped `B1` frame within the same tick (L2-009 AC1, AC2). Paused or ended rides send none, and the last segment releases the bike to its lowest level (L2-010).

![Sequence diagram: send the target at a segment start](diagrams/sequence-segment-start.png)
