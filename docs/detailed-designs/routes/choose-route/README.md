# Choose a route

## Overview

The rider starts every ride by choosing a route. The home screen lists the routes that ship with
Quest; each card shows the route's name, its length in minutes, its laps and a profile of its
segments. Choosing a card opens the route's details, and Ride this route makes it the route of the
next ride.

**route profile** — bar drawing of a route's timeline in which each bar's width is a segment's
duration and its height the target resistance

**next ride** — ride the setup screen prepares: its route, its scenery (choose-scenery) and its
rider (whos-riding)

The profile tells work segments apart from the others by more than colour: work bars are hatched
and every kind carries its icon, as in the mocks' legend.

## Description

- **`HomePage`** (`quest`, route `/`) — lists `ROUTE_CATALOG.list()` as route cards under "All
  routes", each a link to `/routes/:id`, with the segment legend beside the heading, which greets
  the current rider by name. While the routes are read it shows card outlines; if they cannot be
  read it says so and offers Try again. Until rides are recorded every card says "Not ridden
  yet"; the featured card (mock `.route-card--feature`, "Ride it again") is the route the rider
  rode last, so it appears with the ride history, and each card then carries the rider's best
  (personal-best).
- **`riderRoutes`** (`quest`, `rider.routes.ts`) — the pages that need a rider, under one lazy
  parent that runs `riderGuard` and binds `ROUTE_CATALOG` to `HttpRouteCatalog`, so the home page,
  route details and the ride flow share one catalog and the routes are read once. An address none
  of them has falls through to not-found.
- **`RouteDetailsPage`** (`quest`, route `/routes/:id`) — the route's name, "30 min · 3 laps · 9
  Work segments", its description and Ride this route, then the profile at full size with its
  lap ruler. The rider's best, their rides on the route (ride-history) and the leaderboard
  (leaderboard) join it with those slices. An unknown ID shows the not-found page at the address
  that was asked for.
- **`RouteCard`** (`@quest/components`, `a[qs-route-card]`, mock block `.route-card`) — name,
  "30 min · 3 laps" and a small profile; its content is the card's foot. `feature` gives the
  larger card with the description.
- **`RouteProfile`** (`@quest/components`, mock block `.profile`) — an SVG of the timeline: each
  bar's width is its seconds and its height its target resistance out of 32, with `data-kind`.
  Work bars carry a hatch pattern over their colour (`.profile__hatch`). The SVG has
  `role="img"` and its name is the profile in words, from `routeSummary`. The large profile of
  route details (`.profile--lg`), with an icon in each bar, comes with that page.
- **`routeSummary(route)`** (`domain/engine/`) — pure: the minutes, the laps, the count of work
  segments and the profile in words, such as "Pyramid 30: warm-up, then 3 laps of 6 segments,
  then cool-down".
- **`SegmentLegend`** (`@quest/components`, mock block `.segment-tag`) — icon and word per kind;
  the Work chip is hatched as the bars are.
- **Large profile** — `RouteProfile` with `size="lg"` prints each bar's target resistance over it
  and the kind's icon inside it; a container query drops both where the bars are too narrow to
  hold them. Its name adds "Target resistance from 8 to 24." **`ProfileAxis`**
  (`@quest/components`, mock block `.profile-axis`) is the lap ruler under it: the warm-up, each
  lap and the cool-down, each marked at its start with its clock time, from
  `RouteTimeline.parts` and `formatClock`.
- **`NextRide`** (`quest`, provided by the `RideFlow` component) — holds the next ride's route as
  a signal. `RideFlow` takes the route ID from the address of `/routes/:id/ride` and chooses it;
  a route that is not shipped shows the not-found page.
- **`RideSetupPage`** — its Route panel shows the next ride's route with its profile and Change,
  which leads back to the routes. Start ride is disabled, with its reason beside it, until `ble`
  is connected: "Connect your bike to start", or "Riding needs Chrome or Edge" where no bike can
  be reached. Once connected it reads the route and its minutes. The scenery, look and playlist
  panels join the page with their slices.

The route ID in the URL is the only state the choice needs, so a reload or a shared link lands on
the same choice.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Routes** (page, `/`): [`default`](../../../mocks/pages/home/default.html), [`loading`](../../../mocks/pages/home/loading.html), [`error`](../../../mocks/pages/home/error.html), [`new-rider`](../../../mocks/pages/home/new-rider.html). Each `.route-card` carries its name, minutes, laps and profile.
- **Route details** (page, `/routes/:id`): [`default`](../../../mocks/pages/route/default.html), [`loading`](../../../mocks/pages/route/loading.html), [`empty`](../../../mocks/pages/route/empty.html), [`error`](../../../mocks/pages/route/error.html), [`not-ridden`](../../../mocks/pages/route/not-ridden.html), [`first-place`](../../../mocks/pages/route/first-place.html), [`long`](../../../mocks/pages/route/long.html).
- **Not found** (page, `/*`): [`default`](../../../mocks/pages/not-found/default.html). An unknown route ID lands here.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-006` | `L1-002` | **Choose a route.**<br>1. Given the routes shipped with the app, when the rider opens the route list, then each route shows its name, its length in minutes, its laps, and a profile of its segments in which work segments are told apart from the others by more than colour.<br>2. Given the route list, when the rider chooses a route, then it is the route of the next ride. |

## Diagrams

### System context

The rider chooses among the routes that ship with Quest; nothing leaves the device.

![C4 system context: choose a route](diagrams/c4-context.png)

### Containers

Pages in `quest` read the catalog in `@quest/domain` and render presentation components from `@quest/components`.

![C4 container view: choose a route](diagrams/c4-container.png)

### Components

Both pages depend on `ROUTE_CATALOG`; the profile is one presentation component at two sizes.

![C4 component view: choose a route](diagrams/c4-component.png)

### Class structure

Pages hold resources and signals; the presentation components take inputs only.

![Class diagram: choose a route](diagrams/class-structure.png)

### Behaviour — choose a route for the next ride

The home screen lists every shipped route with its profile (L2-006 AC1); choosing one and Ride this route makes it the next ride's route (L2-006 AC2).

![Sequence diagram: choose a route for the next ride](diagrams/sequence-choose.png)
