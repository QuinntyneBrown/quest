# Power model

## Overview

The Echelon bike reports cadence and resistance but not power. Quest estimates power in watts
from the two, with one model used everywhere a watt is shown or summed: the ride screen, the
ride's record, the work energy and therefore the personal best. One model means the number on the
screen, the number in the record and the number the best is judged on always agree.

**cadence** — crank revolutions per minute the bike reports in its `D1` frames

**estimated power** — watts computed from cadence and the resistance the bike reports

The L2 requirement leaves the model to this design. Quest adopts the model of the ride study
(`docs/mocks/ride/src/ride.js`):

`P(r, c) = (22 + 13.45 × r) × (c / 86)^1.6` watts, with `P = 0` when `c = 0`

where `r` is the reported resistance and `c` the cadence in rpm. At resistance 12 and 86 rpm it
gives 183 W. The coefficients are fitted to the study's feel, not measured on a bike; a
calibration against a power meter is `<TO SUPPLY>`.

## Description

- **`estimatePower(resistance, cadence)`** (`domain/engine/power-model.ts`) — the model above as a
  pure function ([ADR 0004](../../../adr/0004-power-model.md)). It returns 0 for a cadence of 0 or
  less and rounds nothing; callers round for display only.
- **`PowerModel`** (`@quest/api`, token `POWER_MODEL`) — contract with one method, `watts(r, c)`.
  `provideRideEngine()` binds the function above. Unit tests prove criterion 2 by sweeping
  cadence at a fixed resistance and resistance at a fixed cadence.
- **`PowerMeter`** (`domain/engine/`) — the one reader of the model during a ride. `watts` is the
  power now, from the cadence and resistance the bike reports, 0 until it has reported a
  resistance. At each second of the ride it adds that second's power to `outputJoules` and
  emits the second with its cadence, resistance and unrounded watts on `second`. It is provided
  beside the engine and follows the ride from its start; a paused ride adds nothing.
- **`LiveStats`** (`@quest/components`, mock block `.live-stats`) — power, cadence and output, the
  watts rounded to whole numbers and the output to a tenth of a kilojoule.
- **Callers** — the ride page shows `PowerMeter.watts` and `outputJoules`; `RideRecorder`
  (record-a-ride) stores the unrounded watts of each `second`; `WorkEnergyMeter` (personal-best)
  sums the same value. None of them computes power any other way.

Both inputs come from the bike: the resistance is the reported value, not the target, so power
follows what the rider actually pedals against while the bike settles.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **The ride** (page, `/ride`): [`default`](../../../mocks/pages/ride/default.html), [`loading`](../../../mocks/pages/ride/loading.html), [`empty`](../../../mocks/pages/ride/empty.html), [`error`](../../../mocks/pages/ride/error.html), [`warm-up`](../../../mocks/pages/ride/warm-up.html), [`cue-work`](../../../mocks/pages/ride/cue-work.html), [`cue-recover`](../../../mocks/pages/ride/cue-recover.html), [`cue-warm-up`](../../../mocks/pages/ride/cue-warm-up.html), [`cue-cool-down`](../../../mocks/pages/ride/cue-cool-down.html), [`behind`](../../../mocks/pages/ride/behind.html), [`recovery`](../../../mocks/pages/ride/recovery.html), [`cool-down`](../../../mocks/pages/ride/cool-down.html), [`countdown`](../../../mocks/pages/ride/countdown.html), [`intensity-change`](../../../mocks/pages/ride/intensity-change.html), [`intensity-recovery`](../../../mocks/pages/ride/intensity-recovery.html), [`intensity-max`](../../../mocks/pages/ride/intensity-max.html), [`no-best`](../../../mocks/pages/ride/no-best.html), [`player-moved`](../../../mocks/pages/ride/player-moved.html), [`player-large`](../../../mocks/pages/ride/player-large.html), [`player-hidden`](../../../mocks/pages/ride/player-hidden.html), [`playlist-end`](../../../mocks/pages/ride/playlist-end.html), [`offline`](../../../mocks/pages/ride/offline.html), [`final`](../../../mocks/pages/ride/final.html), [`finishing`](../../../mocks/pages/ride/finishing.html). `.live-stats` shows power in watts.
- **Ride summary** (page, `/rides/:id`): [`default`](../../../mocks/pages/summary/default.html), [`new-best`](../../../mocks/pages/summary/new-best.html), [`moved-up`](../../../mocks/pages/summary/moved-up.html), [`first-ride`](../../../mocks/pages/summary/first-ride.html), [`ended-early`](../../../mocks/pages/summary/ended-early.html), [`loading`](../../../mocks/pages/summary/loading.html), [`error`](../../../mocks/pages/summary/error.html), [`read-only`](../../../mocks/pages/summary/read-only.html). Average and max power and the power chart.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-012` | `L1-005` | **Power.**<br>The bike reports cadence and resistance but not power. Quest estimates power in watts from cadence and resistance with one power model, fixed in the detailed design and used everywhere a watt is shown or summed.<br>1. Given a cadence of 0 rpm, when power is estimated, then it is 0 W.<br>2. Given a fixed resistance, when cadence rises, then the estimated power rises; and given a fixed cadence, when resistance rises, then the estimated power rises.<br>3. Given the same cadence and resistance, when power is estimated on the ride screen, in the record and in the personal best, then all three give the same value. |

## Diagrams

### System context

Power is estimated on the device from what the bike reports.

![C4 system context: power model](diagrams/c4-context.png)

### Containers

The model is a pure function in `@quest/domain`, bound to a token in `@quest/api`.

![C4 container view: power model](diagrams/c4-container.png)

### Components

One token, one function: the recorder computes watts once per sample and every other reader takes the sample's value.

![C4 component view: power model](diagrams/c4-component.png)

### Class structure

The four coefficients are named constants, so a later calibration changes one class.

![Class diagram: power model](diagrams/class-structure.png)

### Behaviour — estimate power once and use it everywhere

Each second the recorder estimates power once from the bike's cadence and resistance; the screen, the record and the work energy read that same value (L2-012 AC3).

![Sequence diagram: estimate power once and use it everywhere](diagrams/sequence-estimate.png)
## Reading the cockpit

Follow the [Magic Patterns ride](https://www.magicpatterns.com/os/gJjMTvJ5Lv7VoxRN41wBc9?file=nTpEemryVJMtAYYe5fTEje). Power, Cadence and Output each read from label down to value and unit. On landscape tablets and desktops give the elapsed time and the three values larger type. Keep the phone row compact.
