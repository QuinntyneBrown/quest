# Personal best

## Overview

Quest's measure of a ride is its work energy: the energy the rider put out during the work
segments only. Warm-up, recovery and cool-down add nothing, so a rider cannot improve their
number by pushing in the easy parts. Each rider has one personal best per route, the ride with
the most work energy among their own finished rides.

**work energy** — sum, over every second of a ride's work segments, of the estimated power, in kJ

**personal best** — the rider's finished ride on a route with the most work energy; a ride that
ended early never counts

The worked example of L2-015: 600 work seconds at 300 W and 900 other seconds at 150 W give
`600 × 300 / 1000 = 180` kJ of work energy; the other seconds add nothing.

## Description

- **`WorkEnergyMeter`** (`domain/engine/`) — `add(kind, watts)` adds the second's watts when the
  segment is `work`, and nothing otherwise; `kj` is the sum. The recorder (record-a-ride) feeds
  it each second and stores its total as the record's `workEnergyKj`. It holds one number. The
  cumulative work energy at each second, which ahead-or-behind reads, joins with that slice.
- **`bestOf`, `bestByRoute`** (`domain/rides/best-book.ts`) — pure queries over closed rides:
  `bestOf(rides)` returns the ride with the highest `workEnergyKj` among rides that did not end
  early, ties going to the earlier ride; `null` when there is none. `bestByRoute(rides)` gives
  one rider's best on each route.
- **`BestService`** (`domain/rides/`, token `BESTS`, contract `Bests` in `@quest/api`) —
  `bestFor(riderId, routeId)` reads the rider's closed rides on the route from the
  `byRiderRoute` index (`RideStore.listOnRoute`) and applies `bestOf`; `bestsFor(riderId)`
  gives the home page every route's best from one read. There is no separate best table, so a
  best can never disagree with the rides it comes from. It is bound on the lazy parent route of
  the rider's pages.
- **Rider scope** — every query takes a rider ID. Quinn is compared with Quinn's own best, never
  with another rider's higher one.
- **`PersonalBest`** (`@quest/components`, mock block `.pb`) — "PB 182.0 kJ" on a route card;
  a card with no best says "Not ridden yet".
- **Route details** — "Your best": the work energy to one decimal, "kJ work energy" and "Set
  Sat 3 May 2025"; a dash and "Not ridden yet. Finish this route once and it becomes your
  best." when there is none. If the rides cannot be read the route still shows, with no best.
- **Ride history** — the row of a route's best carries the PB tag, from `bestByRoute` over the
  rides already listed.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Route details** (page, `/routes/:id`): [`default`](../../../mocks/pages/route/default.html), [`loading`](../../../mocks/pages/route/loading.html), [`empty`](../../../mocks/pages/route/empty.html), [`error`](../../../mocks/pages/route/error.html), [`not-ridden`](../../../mocks/pages/route/not-ridden.html), [`first-place`](../../../mocks/pages/route/first-place.html), [`long`](../../../mocks/pages/route/long.html). "Your best" with its date; `not-ridden` shows no best.
- **Routes** (page, `/`): [`default`](../../../mocks/pages/home/default.html), [`loading`](../../../mocks/pages/home/loading.html), [`error`](../../../mocks/pages/home/error.html), [`new-rider`](../../../mocks/pages/home/new-rider.html). Each route card carries the rider's best.
- **Ride summary** (page, `/rides/:id`): [`default`](../../../mocks/pages/summary/default.html), [`new-best`](../../../mocks/pages/summary/new-best.html), [`moved-up`](../../../mocks/pages/summary/moved-up.html), [`first-ride`](../../../mocks/pages/summary/first-ride.html), [`ended-early`](../../../mocks/pages/summary/ended-early.html), [`loading`](../../../mocks/pages/summary/loading.html), [`error`](../../../mocks/pages/summary/error.html), [`read-only`](../../../mocks/pages/summary/read-only.html). `new-best`.
- **Ride history** (page, `/history`): [`default`](../../../mocks/pages/history/default.html), [`loading`](../../../mocks/pages/history/loading.html), [`empty`](../../../mocks/pages/history/empty.html), [`error`](../../../mocks/pages/history/error.html), [`no-results`](../../../mocks/pages/history/no-results.html), [`long`](../../../mocks/pages/history/long.html). The PB tag.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-015` | `L1-006` | **Personal best.**<br>A ride's work energy is the sum, over every second of its work segments, of the estimated power, in kJ. Warm-up, recovery and cool-down seconds add nothing. The personal best on a route is the ride on that route with the most work energy, among that rider's own rides (L2-030).<br>1. Given a ride whose work segments last 600 seconds at 300 W and whose other segments last 900 seconds at 150 W, when its work energy is computed, then it is 180 kJ.<br>2. Given two finished rides by the same rider on the same route with 170 kJ and 180 kJ of work energy, when that rider's best on the route is looked up, then it is the 180 kJ ride.<br>6. Given Quinn's best on a route is 180 kJ and another rider's is 200 kJ, when Quinn rides it, then Quinn is compared with his own 180 kJ.<br>3. Given a finished ride beats the route's best, when it is saved, then it becomes the best and the summary says it is a new personal best.<br>4. Given a ride ended early, when bests are compared, then it can never become the best.<br>5. Given a route never ridden to the end, when the rider looks at it, then it shows no best. |

## Diagrams

### System context

The rider's best is worked out on the device from their own rides.

![C4 system context: personal best](diagrams/c4-context.png)

### Containers

The rules are pure helpers in `@quest/domain`; the rides they read are in IndexedDB.

![C4 container view: personal best](diagrams/c4-container.png)

### Components

The best is derived from rides on every read, through `BestBook`, so no stored best can go stale.

![C4 component view: personal best](diagrams/c4-component.png)

### Class structure

`WorkEnergyMeter` counts work seconds only; `BestBook` excludes early rides and breaks ties by date.

![Class diagram: personal best](diagrams/class-structure.png)

### Behaviour — count work energy and look up the best

Only work seconds add to work energy (L2-015 AC1). The best is the rider's own highest finished ride, never an early one, and a route never finished has none (L2-015 AC2, AC4, AC5, AC6).

![Sequence diagram: count work energy and look up the best](diagrams/sequence-best.png)
