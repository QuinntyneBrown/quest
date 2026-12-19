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

- **`rankRiders(bests)`** (`domain/rides/`) — pure: takes one best per rider, sorts by work
  energy descending and then by `startedAt` ascending, and numbers the places from 1; no two
  riders share a place. Riders without a best are absent. `ordinal(place)` says a place in
  words.
- **`LeaderboardService`** (`domain/rides/`, token `LEADERBOARD`, contract `Leaderboard` in
  `@quest/api`) — `forRoute(routeId, { excludingRideId })` asks each of the device's riders for
  their closed rides on the route (`RideStore.listOnRoute`), takes each one's best with `bestOf`
  and ranks them, with the rider beside each. A household has a handful of riders, so that is a
  handful of reads and needs no new index. Leaving one ride out gives the leaderboard as it
  stood before that ride, which the summary uses for before and after. It is bound on the lazy
  parent route of the rider's pages.
- **`LeaderboardList`** (`@quest/components`, mock block `.leaderboard`) — rows with the place
  (a trophy with the text "1st" for the first), the rider's avatar and name, the date of the
  ride and the kJ. The current rider's row carries `aria-current="true"` and the word You.
- **Placement** — `RouteDetailsPage` shows it beside "Your best" on a wide screen and under it
  on a phone, with "No one has finished this route yet. The first rider to finish it leads."
  when it is empty. The summary links to it with See leaderboard.
- **Moving up** — after a ride that is a new best, the summary compares the rider's place with
  and without the ride; if it is higher it says "You're now 2nd on <route>" in the hero. A
  first finished ride says "You are 2nd of 3 on this route."; a past best says "…and 2nd of 4 on
  this device." A place is named only when more than one rider is ranked.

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
