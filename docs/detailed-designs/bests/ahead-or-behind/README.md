# Ahead or behind, live

## Overview

While riding a route they have finished before, the rider races their own best. The ride screen
says, live, whether they are ahead or behind and by how many kJ, comparing their work energy so
far with the best ride's work energy at the same point of the route. Outside work segments
neither ride adds work energy, so the gap holds still.

**race** — live comparison between the ride's work energy so far and the best ride's at the same
second of the route

**gap** — the race's difference in kJ; positive is ahead, negative is behind

On a route with no best there is nothing to race, and the panel shows the work energy so far.

## Description

- **`RaceTracker`** (`domain/rides/`, provided by `provideRaceTracker()` from the `RideFlow`
  component) — when a ride starts it asks `BESTS` for the rider's best on the route, reads that
  ride's samples once and turns them into a `Float32Array` of cumulative work energy after each
  second (`cumulativeWorkEnergy`), about 14 kB for an hour, so the ride holds a fixed amount.
  Each second it adds the second's power to its own `WorkEnergyMeter` and, on work seconds,
  compares it with the best's at the same elapsed second. `state` is `null` until the best has
  been looked for; work done before then is counted. A best that cannot be read is no best.
- **`RaceState`** (`@quest/api`) — `{ state: 'ahead' | 'behind' | 'level' | 'none', gapKj,
  workKj, bestKj, bestTotalKj }`. `none` means no best. The state follows the gap as the screen
  shows it, to a tenth of a kJ, so "Ahead" never stands beside "0.0 kJ"; a gap that shows as
  0.0 is `level`.
- **Same point** — both rides run the same timeline, so the same elapsed second is the same point
  of the route. A pause stops the elapsed second, so it does not move the race.
- **Held outside work** — the race is worked out on work seconds alone, so through a warm-up, a
  recovery and a cool-down the gap is the same object, unchanged (L2-016 AC3).
- **Announcements** — `RaceTracker` exposes `changed`, emitted only when the side changes
  between ahead and behind; passing through level says nothing. The ride page writes it into a
  polite live region of its own, once.
- **`RacePanel`** (`@quest/components`, mock block `.race`) — the words "Ahead of your best",
  "Behind your best" or "Level with your best", an icon for each (`trending-up`,
  `trending-down`, `minus`) and the gap such as "+4.2 kJ" or "−3.1 kJ". Colour is a third
  carrier, never the only one. Two lanes show the rider's work energy and the best's at this
  point, each as a share of the best's whole. Outside a work segment it says "Held still until
  the next Work segment." With no best it shows "Work energy", the running kJ and "Set your
  first best on <route>: finish the route." It is not shown once the ride is over.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **The ride** (page, `/ride`): [`default`](../../../mocks/pages/ride/default.html), [`loading`](../../../mocks/pages/ride/loading.html), [`empty`](../../../mocks/pages/ride/empty.html), [`error`](../../../mocks/pages/ride/error.html), [`warm-up`](../../../mocks/pages/ride/warm-up.html), [`cue-work`](../../../mocks/pages/ride/cue-work.html), [`cue-recover`](../../../mocks/pages/ride/cue-recover.html), [`cue-warm-up`](../../../mocks/pages/ride/cue-warm-up.html), [`cue-cool-down`](../../../mocks/pages/ride/cue-cool-down.html), [`behind`](../../../mocks/pages/ride/behind.html), [`recovery`](../../../mocks/pages/ride/recovery.html), [`cool-down`](../../../mocks/pages/ride/cool-down.html), [`countdown`](../../../mocks/pages/ride/countdown.html), [`intensity-change`](../../../mocks/pages/ride/intensity-change.html), [`intensity-recovery`](../../../mocks/pages/ride/intensity-recovery.html), [`intensity-max`](../../../mocks/pages/ride/intensity-max.html), [`no-best`](../../../mocks/pages/ride/no-best.html), [`player-moved`](../../../mocks/pages/ride/player-moved.html), [`player-large`](../../../mocks/pages/ride/player-large.html), [`player-hidden`](../../../mocks/pages/ride/player-hidden.html), [`playlist-end`](../../../mocks/pages/ride/playlist-end.html), [`offline`](../../../mocks/pages/ride/offline.html), [`final`](../../../mocks/pages/ride/final.html), [`finishing`](../../../mocks/pages/ride/finishing.html). `default` is ahead, `behind` is behind, `no-best` shows the work energy so far, `recovery` shows the gap held.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-016` | `L1-006` | **Ahead or behind, live.**<br>During a ride on a route with a best, Quest compares the work energy so far with the best ride's work energy at the same point of the route.<br>1. Given a ride whose work energy is higher than the best ride's at the same point, when the rider looks at the ride screen, then it says they are ahead and by how many kJ.<br>2. Given a ride whose work energy is lower than the best ride's at the same point, when the rider looks at the ride screen, then it says they are behind and by how many kJ.<br>3. Given a ride in a warm-up, recovery or cool-down segment, when time passes, then the difference does not change.<br>4. Given the state changes between ahead and behind, when it changes, then it is announced to a screen reader once, and shown by words and an icon, not by colour alone.<br>5. Given a route with no best, when the rider rides it, then the screen shows the work energy so far instead of a comparison. |

## Diagrams

### System context

The race is worked out on the device from the rider's own records.

![C4 system context: ahead or behind, live](diagrams/c4-context.png)

### Containers

`@quest/domain` loads the best ride once from IndexedDB and compares each second.

![C4 container view: ahead or behind, live](diagrams/c4-container.png)

### Components

The tracker reads the meter and the best's cumulative array; the page announces changes; the panel draws the state.

![C4 component view: ahead or behind, live](diagrams/c4-component.png)

### Class structure

The best ride becomes one fixed-size array at ride start, so the race allocates nothing per second.

![Class diagram: ahead or behind, live](diagrams/class-structure.png)

### Behaviour — compare with the best each second

Each second the tracker compares work energy so far with the best's at the same second; the gap only moves in work segments, and a change of side is announced once (L2-016).

![Sequence diagram: compare with the best each second](diagrams/sequence-race.png)
