# Ride screen and segment cue

## Overview

The ride screen is the cockpit the rider glances at while pedalling hard. The 3D scene fills it
(ride-scene); panels over the scene say what the bike is doing and what comes next. When a
segment starts, a large label for its kind pulses over the scene so it cannot be missed, then
settles into the segment panel.

**cockpit** — layout of panels over the scene: the top bar (clock, lap, live stats, `ble`, pause),
the route strip, the segment panel, ahead or behind, the intensity control and the resistance
read-out with the player

**segment cue** — large pulsing label naming the kind of the segment that just started

This feature draws the read-out that L2-009 AC3 asks for, the lap of L2-005 AC2 and the cue of
L2-032. The values come from the ride engine (run-a-ride) and the resistance controller
(send-target-resistance); the layout and its states come from the ride mocks.

## Description

- **`RidePage`** (`quest`, `/routes/:id/ride/riding`, inside the ride flow) — the cockpit grid of
  the mock (`.cockpit` with the areas `top`, `segment`, `race`, `intensity` and `bottom`). It
  binds engine and link signals to presentation components and places the player (pip-player)
  and the map (ride-map) in free corners. Until the 3D scene is built a dark gradient stands in
  for it, tinted by the current segment's kind. The app's header, banner and page margins are
  not drawn on this page, so the rider cannot be switched during a ride. When the route is
  ridden to its end the segment panel gives way to "Ride complete" with the way back to the
  routes, until the ride summary exists.
- **`rideReadout(entries, elapsed)`** (`domain/engine/`) — pure: the current entry and the next,
  the seconds left in the segment and in the ride, the share of the segment left for the
  draining bar, whether the segment is in its last 3 seconds, and the lap in words: "Lap 1 of 3
  next" during the warm-up, "Lap 2 of 3" in a lap, "Cool-down" after the last.
- **`RideClock`** (`.ride-clock`) and **`RideLap`** (`.ride-lap`) — elapsed time, time left and
  "Lap 2 of 3" (L2-005 AC2). The clock is a `timer`, named with both times.
- **`RouteStrip`** (`.route-strip`) — the whole timeline as a thin strip with a marker where the
  rider is; what is ridden is dimmed. It is one picture named "Ride progress: 14:28 of 30:00".
- **`SegmentPanel`** (`.segment-panel`) — the current kind as icon and word, the time left in the
  segment as a large countdown with a draining bar, and the next segment's kind, target and
  length, or "Ride complete" after the last (L2-009 AC3). In the last 3 seconds it carries
  `data-countdown`.
- **`Resistance`** (`.resistance`) — target resistance and the resistance the bike reports
  (send-target-resistance), marked `data-settling`, and said in words, while the two differ. The
  target shown is the one sent: the route's value within the bike's range.
- **`Ble`** (`.ble`) — the link state as an icon and words, a `status`.
- Live stats, the pause button, the race against the best and the intensity control join the
  cockpit with their slices.
- **`SegmentCue`** (`.cue`) — while the cue is shown it draws "Work" with the new target
  resistance, "Recover", "Warm-up" or "Cool-down", pulsing three beats over `--duration-cue`
  (2000 ms), the work cue harder and with a glow. It sits in the cockpit grid where the scene is
  clear, the centre band, or the free row on a phone, so it is never over the target resistance,
  the intensity control or ahead or behind. It is hidden from assistive technology: a visually
  hidden `aria-live="polite"` region on the page says "Work. Target resistance 24." once and is
  emptied when the cue settles. Under `prefers-reduced-motion: reduce` it fades in once instead
  of pulsing.
- **`SegmentCueTimer`** (`domain/engine/`) — pure state for the cue: the segment that started,
  for exactly 2 seconds on the `Clock`, then nothing; a segment that starts during a cue gets
  its own 2 seconds. It is provided beside the engine by `provideRideEngine()` and follows the
  ride from its start, so the first segment is cued too. The page shows the cue only while the
  ride is running.

All presentation components are in `@quest/components`, take inputs and emit outputs, and use the
mocks' BEM blocks. Each segment kind always shows its icon and its word, never colour alone.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **The ride** (page, `/ride`): [`default`](../../../mocks/pages/ride/default.html), [`loading`](../../../mocks/pages/ride/loading.html), [`empty`](../../../mocks/pages/ride/empty.html), [`error`](../../../mocks/pages/ride/error.html), [`warm-up`](../../../mocks/pages/ride/warm-up.html), [`cue-work`](../../../mocks/pages/ride/cue-work.html), [`cue-recover`](../../../mocks/pages/ride/cue-recover.html), [`cue-warm-up`](../../../mocks/pages/ride/cue-warm-up.html), [`cue-cool-down`](../../../mocks/pages/ride/cue-cool-down.html), [`behind`](../../../mocks/pages/ride/behind.html), [`recovery`](../../../mocks/pages/ride/recovery.html), [`cool-down`](../../../mocks/pages/ride/cool-down.html), [`countdown`](../../../mocks/pages/ride/countdown.html), [`intensity-change`](../../../mocks/pages/ride/intensity-change.html), [`intensity-recovery`](../../../mocks/pages/ride/intensity-recovery.html), [`intensity-max`](../../../mocks/pages/ride/intensity-max.html), [`no-best`](../../../mocks/pages/ride/no-best.html), [`player-moved`](../../../mocks/pages/ride/player-moved.html), [`player-large`](../../../mocks/pages/ride/player-large.html), [`player-hidden`](../../../mocks/pages/ride/player-hidden.html), [`playlist-end`](../../../mocks/pages/ride/playlist-end.html), [`offline`](../../../mocks/pages/ride/offline.html), [`final`](../../../mocks/pages/ride/final.html), [`finishing`](../../../mocks/pages/ride/finishing.html). `warm-up`, `recovery`, `cool-down` and `countdown` are the segment panel's states; `cue-work`, `cue-recover`, `cue-warm-up` and `cue-cool-down` are the cue.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-009` | `L1-004` | **Send the target resistance.**<br>1. Given a ride in progress, when a segment starts, then Quest sends a set-resistance frame for that segment's target resistance (after the intensity of L2-024 for a work segment) within 1 second.<br>2. Given a target resistance outside the bike's reported range, when Quest sends it, then it is clamped to the nearest end of that range.<br>3. Given a ride in progress, when the rider looks at the ride screen, then it shows the resistance the bike reports and the target resistance, the kind of the current segment, the time left in it, and the kind and target of the next one. |
| `L2-005` | `L1-002` | **Laps.**<br>Warm-up segments run once at the start and cool-down segments once at the end; the segments between them repeat once per lap.<br>1. Given a route of warm-up, work, recovery, cool-down and 3 laps, when it is ridden through, then the order is warm-up, then work and recovery three times, then cool-down.<br>2. Given a ride in progress, when the rider looks at the ride screen, then it shows the current lap and the number of laps, such as "Lap 2 of 3". |
| `L2-032` | `L1-004` | **Segment change cue.**<br>Between segment changes the ride screen is calm. When a segment starts, a large label for its kind pulses over the scene so the rider cannot miss it, then settles into the segment panel.<br>1. Given a ride in progress, when a work segment starts, then a large pulsing "Work" label is shown with the new target resistance, and when a recovery segment starts, a large pulsing "Recover" label is shown; warm-up and cool-down get the same cue with their own names.<br>2. Given the cue is shown, when about 2 seconds pass, then it settles into the segment panel and no longer covers the scene.<br>3. Given a segment starts, when the cue is shown, then it is announced to a screen reader once, and it never covers the target resistance, the intensity control or ahead or behind.<br>4. Given `prefers-reduced-motion: reduce`, when the cue is shown, then it fades in and out instead of pulsing. |

## Diagrams

### System context

The rider reads the cockpit on the device beside the bike.

![C4 system context: ride screen and segment cue](diagrams/c4-context.png)

### Containers

The page in `quest` binds `@quest/domain` signals to `@quest/components` panels over the `@quest/world` scene.

![C4 container view: ride screen and segment cue](diagrams/c4-container.png)

### Components

Every panel is a presentation component; the cue's timing lives in a helper so it is tested without a browser.

![C4 component view: ride screen and segment cue](diagrams/c4-component.png)

### Class structure

The page derives `next` and `secondsLeft` from the engine; the cue reads a `CueState` the timer settles after 2 seconds.

![Class diagram: ride screen and segment cue](diagrams/class-structure.png)

### Behaviour — show the segment cue

A segment start shows the cue with its kind and target, announces it once, and settles it into the segment panel after 2 seconds (L2-032, L2-009 AC3).

![Sequence diagram: show the segment cue](diagrams/sequence-segment-cue.png)

## Tablet ride (006, L2-026, L2-038)

At landscape heights through 49 rem, reduce panel spacing and type together. Use a 30vw column bounded by 17 and 21 rem, a flexible scene and a dedicated rail. The bottom row keeps a square 6 rem map next to resistance. Place the optional player in the free column beside the rail so it cannot increase the height of the bottom row. At 31 rem high or less, use a 5 rem map and compress the card and rail spacing, keeping 44 px targets. Retain the dynamic viewport height and natural overflow for enlarged text.

![Ride in fullscreen](diagrams/sequence-fullscreen.png)

The shared Fullscreen control listens on the document and requests its root on click. Hide the round action when unsupported. The browser owns the actual state. Keep fullscreen on departure and let the header take over. No engine, scene or screen lock restart. A separate visibility listener requests a screen wake lock while visible and releases it on departure, including a late grant. Missing or denied APIs leave riding available.
