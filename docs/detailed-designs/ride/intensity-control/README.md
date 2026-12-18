# Intensity control

## Overview

The intensity control lets the rider make a route harder or easier without editing it. It is
drawn like a thermometer with levels 1 to 10 and starts at 5, the route as written. Moving it
scales the target resistance of the work segments from that moment on; warm-up, recovery and
cool-down keep the route's values.

**intensity** — level 1 to 10 chosen by the rider during a ride; 5 is the route as written

**intensity factor** — `1 + 0.1 × (level − 5)`, from 0.6 at level 1 to 1.5 at level 10

A ride at any intensity is compared with the best as it is, so a higher intensity can set a new
best. Each change is stored in the ride's record with the second it was made.

## Description

- **`IntensityScale`** (`domain/engine/`) — pure: `target(segment, level)` returns
  `round(segment.targetResistance × (1 + 0.1 × (level − 5)))` for a work segment and the route's
  value for any other kind. The resistance controller clamps the result to the bike's range.
  Level 7 on a target of 20 gives 24.
- **`IntensityState`** (`domain/engine/`) — the level as a signal, 5 at every ride start, with
  `raise()` and `lower()` that do nothing at 10 and 1. Each change appends
  `{ second, level }` to the record's intensity log and, during a work segment, asks the
  controller to resend the scaled target at once, within 1 second.
- **`Thermometer`** (`@quest/components`, selector `qs-intensity`, mock block `.thermo`) — the
  tube of ten levels, the bulb with the number, raise and lower buttons of 52 px. The tube is
  `role="slider"` with `aria-valuemin="1"`, `aria-valuemax="10"`, `aria-valuenow` and
  `aria-valuetext="7 of 10"`. Arrow keys, a tap on a level and a vertical drag (pointer events)
  each emit `levelChange`. Colour runs from cool through lime to hot, and the number always shows.
- **Comparison** — the work energy of a ride is compared with the best as recorded
  (personal-best); intensity takes no part in the comparison.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **The ride** (page, `/ride`): [`default`](../../../mocks/pages/ride/default.html), [`loading`](../../../mocks/pages/ride/loading.html), [`empty`](../../../mocks/pages/ride/empty.html), [`error`](../../../mocks/pages/ride/error.html), [`warm-up`](../../../mocks/pages/ride/warm-up.html), [`cue-work`](../../../mocks/pages/ride/cue-work.html), [`cue-recover`](../../../mocks/pages/ride/cue-recover.html), [`cue-warm-up`](../../../mocks/pages/ride/cue-warm-up.html), [`cue-cool-down`](../../../mocks/pages/ride/cue-cool-down.html), [`behind`](../../../mocks/pages/ride/behind.html), [`recovery`](../../../mocks/pages/ride/recovery.html), [`cool-down`](../../../mocks/pages/ride/cool-down.html), [`countdown`](../../../mocks/pages/ride/countdown.html), [`intensity-change`](../../../mocks/pages/ride/intensity-change.html), [`intensity-recovery`](../../../mocks/pages/ride/intensity-recovery.html), [`intensity-max`](../../../mocks/pages/ride/intensity-max.html), [`no-best`](../../../mocks/pages/ride/no-best.html), [`player-moved`](../../../mocks/pages/ride/player-moved.html), [`player-large`](../../../mocks/pages/ride/player-large.html), [`player-hidden`](../../../mocks/pages/ride/player-hidden.html), [`playlist-end`](../../../mocks/pages/ride/playlist-end.html), [`offline`](../../../mocks/pages/ride/offline.html), [`final`](../../../mocks/pages/ride/final.html), [`finishing`](../../../mocks/pages/ride/finishing.html). `intensity-change` shows the tip after a change; `intensity-recovery` shows that recovery keeps the route's value; `intensity-max` shows level 10 with raise disabled.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-024` | `L1-011` | **Intensity control.**<br>The intensity control has levels 1 to 10 and starts at 5 for each ride. A work segment's target resistance is the route's value times `1 + 0.1 × (level − 5)`, rounded to the nearest whole level and clamped to the bike's range. Level 5 is the route as written.<br>1. Given a route is loaded, when the ride starts, then the control is at level 5.<br>2. Given a work segment with a target resistance of 20, when the rider raises the control to 7 during it, then the target resistance becomes 24 within 1 second, and later work segments are scaled by the same factor.<br>3. Given the control is at 7, when a warm-up, recovery or cool-down segment runs, then its target resistance is the route's value.<br>4. Given the control at 1 or 10, when the rider tries to lower or raise it further, then it does not move.<br>5. Given the ride screen, when the rider uses the control, then it is drawn like a thermometer, works by touch, by dragging and by the arrow keys, and is announced as a slider with its level. |
| `L2-025` | `L1-011` | **Intensity and the personal best.**<br>1. Given a ride at any intensity, when its work energy is compared with the route's best, then it is compared as it is, so a higher intensity can lead to a new best.<br>2. Given a finished ride, when its record is saved, then it holds every change of intensity with the time it was made. |

## Diagrams

### System context

The rider changes the intensity during a ride; Quest sends the scaled target to the bike.

![C4 system context: intensity control](diagrams/c4-context.png)

### Containers

The scaling lives in `@quest/domain`; the control is a presentation component; the log is saved with the ride in IndexedDB.

![C4 container view: intensity control](diagrams/c4-container.png)

### Components

The control emits a level only. `IntensityState` decides, logs and asks the controller to resend.

![C4 component view: intensity control](diagrams/c4-component.png)

### Class structure

The factor is a static pure function; the state owns the change log that the record keeps.

![Class diagram: intensity control](diagrams/class-structure.png)

### Behaviour — raise the intensity during a work segment

Raising the control from 5 to 7 on a work target of 20 sends 24 within 1 second and logs the change; recovery keeps the route's value, and level 10 does not move further (L2-024, L2-025 AC2).

![Sequence diagram: raise the intensity during a work segment](diagrams/sequence-raise.png)
