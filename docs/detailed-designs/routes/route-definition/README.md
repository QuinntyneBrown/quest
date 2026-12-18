# Route definition and laps

## Overview

A route is the workout Quest runs: an ordered list of segments, each with a kind, a duration and
a target resistance, repeated for a number of laps. Routes are written by hand by the developer
and shipped with the app as files. They say nothing about scenery; scenery is chosen separately
(choose-scenery).

**segment** — part of a route with one kind (`warm-up`, `work`, `recovery` or `cool-down`), a
duration in seconds and a target resistance from 1 to 32

**lap** — one pass through the segments between the warm-up and the cool-down

**timeline** — the route expanded into the exact order a ride runs: warm-up once, the middle
segments once per lap, cool-down once, each with its start second and lap number

This feature defines the route file, validates it at build time and expands it into the
timeline every other slice reads: the ride engine, the profile, the route strip, the lap read-out
and the personal best.

## Description

- **`Route`**, **`Segment`**, **`SegmentKind`** (`@quest/api`) — the types. `Route` holds `id`,
  `name`, `description`, `laps` and `segments`; it has no scenery field.
- **Route files** (`frontend/projects/quest/public/routes/*.json`) — one JSON file per route plus
  an `index.json` listing them. The first set is the mocks' cast: Pyramid 30, Tabata Ladder 20,
  Sprint Sixes 25, Threshold Steps 40 and Long Climb 45.
- **`validateRoute(input)`** (`domain/engine/`) — pure validator. It refuses a route with no
  segment, an unknown kind, a duration under 1 second, a target resistance outside 1 to 32, fewer
  than 1 lap, or any scenery field. Each refusal is a `RouteError` with `code`, `routeId` and
  `field`, such as `segments[3].targetResistance`.
- **`validate-routes` build step** (`frontend/scripts/validate-routes.mjs`) — runs `validateRoute`
  on every shipped file before `ng build` and exits non-zero on the first refusal, so a bad route
  fails the build and CI.
- **`RouteTimeline`** (`domain/engine/`) — expands a route: warm-up segments at the start, the
  remaining segments up to the first cool-down repeated `laps` times, cool-down segments at the
  end. Each `TimelineEntry` carries `start`, `seconds`, `kind`, `targetResistance` and `lap`
  (0 for warm-up and cool-down). `length` is the sum of the entries' seconds.
- **`HttpRouteCatalog`** (`domain/storage/`, token `ROUTE_CATALOG`) — fetches the same-origin
  route files, validates each again and caches the parsed routes for the session.
- **`LapReadout`** (`@quest/components`, mock block `.ride-lap`) — "Lap 2 of 3" from the current
  entry's `lap` and the route's `laps`.

The worked example of L2-004 AC1 is a 2-lap route whose one-lap segments total 600 seconds: the
route's length is 1200 seconds, 20 minutes.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Route details** (page, `/routes/:id`): [`default`](../../../mocks/pages/route/default.html), [`loading`](../../../mocks/pages/route/loading.html), [`empty`](../../../mocks/pages/route/empty.html), [`error`](../../../mocks/pages/route/error.html), [`not-ridden`](../../../mocks/pages/route/not-ridden.html), [`first-place`](../../../mocks/pages/route/first-place.html), [`long`](../../../mocks/pages/route/long.html). The profile (`.profile`) and lap ruler show the expanded timeline.
- **The ride** (page, `/ride`): [`default`](../../../mocks/pages/ride/default.html), [`loading`](../../../mocks/pages/ride/loading.html), [`empty`](../../../mocks/pages/ride/empty.html), [`error`](../../../mocks/pages/ride/error.html), [`warm-up`](../../../mocks/pages/ride/warm-up.html), [`cue-work`](../../../mocks/pages/ride/cue-work.html), [`cue-recover`](../../../mocks/pages/ride/cue-recover.html), [`cue-warm-up`](../../../mocks/pages/ride/cue-warm-up.html), [`cue-cool-down`](../../../mocks/pages/ride/cue-cool-down.html), [`behind`](../../../mocks/pages/ride/behind.html), [`recovery`](../../../mocks/pages/ride/recovery.html), [`cool-down`](../../../mocks/pages/ride/cool-down.html), [`countdown`](../../../mocks/pages/ride/countdown.html), [`intensity-change`](../../../mocks/pages/ride/intensity-change.html), [`intensity-recovery`](../../../mocks/pages/ride/intensity-recovery.html), [`intensity-max`](../../../mocks/pages/ride/intensity-max.html), [`no-best`](../../../mocks/pages/ride/no-best.html), [`player-moved`](../../../mocks/pages/ride/player-moved.html), [`player-large`](../../../mocks/pages/ride/player-large.html), [`player-hidden`](../../../mocks/pages/ride/player-hidden.html), [`playlist-end`](../../../mocks/pages/ride/playlist-end.html), [`offline`](../../../mocks/pages/ride/offline.html), [`final`](../../../mocks/pages/ride/final.html), [`finishing`](../../../mocks/pages/ride/finishing.html). `.ride-lap` shows "Lap 2 of 3"; `.route-strip` shows the whole timeline.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-004` | `L1-002` | **Route definition.**<br>A route is a file written by hand by the developer and shipped with the app. It holds an ID, a name, a description, a number of laps, and an ordered list of segments. Each segment has a kind (`warm-up`, `work`, `recovery` or `cool-down`), a duration in seconds and a target resistance. The route's length is the sum of the durations of one lap, times the laps. A route holds no scenery.<br>1. Given a route with 2 laps whose segments last 600 seconds in total, when Quest loads it, then its length is 20 minutes.<br>2. Given a route file, when it is validated, then it is refused if it has no segment, a segment kind other than the four, a duration under 1 second, a target resistance outside 1 to 32, fewer than 1 lap, or any scenery field, and the refusal names the route and the field.<br>3. Given the routes shipped with the app, when the build runs, then every route passes this validation, or the build fails. |
| `L2-005` | `L1-002` | **Laps.**<br>Warm-up segments run once at the start and cool-down segments once at the end; the segments between them repeat once per lap.<br>1. Given a route of warm-up, work, recovery, cool-down and 3 laps, when it is ridden through, then the order is warm-up, then work and recovery three times, then cool-down.<br>2. Given a ride in progress, when the rider looks at the ride screen, then it shows the current lap and the number of laps, such as "Lap 2 of 3". |

## Diagrams

### System context

The rider rides routes that ship inside Quest; no other system is involved.

![C4 system context: route definition and laps](diagrams/c4-context.png)

### Containers

Route files are static assets; `@quest/domain` loads, validates and expands them behind `@quest/api` types.

![C4 container view: route definition and laps](diagrams/c4-container.png)

### Components

One validator serves both the build step and the runtime catalog, and one timeline serves every reader of a route.

![C4 component view: route definition and laps](diagrams/c4-component.png)

### Class structure

A `Route` owns its segments; a `RouteTimeline` owns the expanded entries. Lap 0 marks warm-up and cool-down entries.

![Class diagram: route definition and laps](diagrams/class-structure.png)

### Behaviour — load, validate and expand a route

The build refuses any bad route before it ships (L2-004 AC3). At run time the catalog validates again and the timeline expands the laps in ride order (L2-005 AC1).

![Sequence diagram: load, validate and expand a route](diagrams/sequence-load-and-expand.png)
