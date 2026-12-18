# Leaderboard

## Overview

Several people ride on one device. The leaderboard ranks them on a route by their personal best:
one row per rider who has finished the route, highest work energy first. A tie goes to the rider
who set the best first. When a new best moves a rider up, the ride's summary names their new
place.

**leaderboard** — ranking of the device's riders on one route by personal best

**place** — a rider's 1-based position on a route's leaderboard

The leaderboard reads the same rides and the same best rule as personal-best; it adds only the
ranking across riders.

## Description

- **`rankRiders(bests)`** (`domain/engine/`) — pure: takes one best per rider, sorts by `workKj`
  descending and then by `startedAt` ascending, and numbers the places. Riders without a best are
  absent.
- **`LeaderboardService`** (`domain/storage/`, token `LEADERBOARD`) — `forRoute(routeId)` reads
  every closed ride on the route, groups them by rider, applies `BestBook.bestFor` to each group
  and ranks the results. `placeOf(riderId, routeId, { excluding })` gives a rider's place with or
  without one ride, which the summary uses for before and after.
- **`LeaderboardList`** (`@quest/components`, mock block `.leaderboard`) — rows with the place
  (a trophy with the text "1st" for the first), the rider's look and name, the date of the ride
  and the kJ. The current rider's row carries `aria-current="true"` and the word You.
- **Placement** — `RouteDetailsPage` shows it beside "Your best"; the summary links to it with See
  leaderboard.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Route details** (page, `/routes/:id`): [`default`](../../../mocks/pages/route/default.html), [`loading`](../../../mocks/pages/route/loading.html), [`empty`](../../../mocks/pages/route/empty.html), [`error`](../../../mocks/pages/route/error.html), [`not-ridden`](../../../mocks/pages/route/not-ridden.html), [`first-place`](../../../mocks/pages/route/first-place.html), [`long`](../../../mocks/pages/route/long.html). `.leaderboard` with the current rider marked You; `first-place` is the current rider on top.
- **Ride summary** (page, `/rides/:id`): [`default`](../../../mocks/pages/summary/default.html), [`new-best`](../../../mocks/pages/summary/new-best.html), [`moved-up`](../../../mocks/pages/summary/moved-up.html), [`first-ride`](../../../mocks/pages/summary/first-ride.html), [`ended-early`](../../../mocks/pages/summary/ended-early.html), [`loading`](../../../mocks/pages/summary/loading.html), [`error`](../../../mocks/pages/summary/error.html), [`read-only`](../../../mocks/pages/summary/read-only.html). `moved-up` names the new place.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-031` | `L1-012` | **Leaderboard.**<br>1. Given riders with personal bests on a route, when anyone opens that route's leaderboard, then it lists each rider once, ranked by their best work energy, highest first, with the kJ and the date of the ride.<br>2. Given a rider who has never finished the route, when the leaderboard is shown, then they are not on it.<br>3. Given two riders with the same best, when the leaderboard is shown, then the one who set it first is ranked first.<br>4. Given a rider sets a new best that moves them up, when the ride's summary is shown, then it says their new place on the leaderboard. |

## Diagrams

### System context

The leaderboard ranks the riders of one device; nothing is shared beyond it.

![C4 system context: leaderboard](diagrams/c4-context.png)

### Containers

Ranking runs in `@quest/domain` over the rides in IndexedDB.

![C4 container view: leaderboard](diagrams/c4-container.png)

### Components

The service applies the same best rule per rider and a pure ranking, so the board and personal-best always agree.

![C4 component view: leaderboard](diagrams/c4-component.png)

### Class structure

`Standing` is the row type; ranking is a pure function tested on its own.

![Class diagram: leaderboard](diagrams/class-structure.png)

### Behaviour — rank the riders on a route

Each rider who finished the route appears once, ranked by best work energy, ties to the earlier best; the summary compares places before and after a ride (L2-031).

![Sequence diagram: rank the riders on a route](diagrams/sequence-rank.png)
