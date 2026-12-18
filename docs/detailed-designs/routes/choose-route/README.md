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

- **`HomePage`** (`quest`, route `/`) — lists `ROUTE_CATALOG.list()` as route cards, the first one
  featured (mock `.route-card--feature`), each with the current rider's best (personal-best).
- **`RouteDetailsPage`** (`quest`, route `/routes/:id`) — the profile at full size with its lap
  ruler, the rider's best, their rides on the route (ride-history) and the leaderboard
  (leaderboard). An unknown ID routes to the not-found page.
- **`RouteCard`** (`@quest/components`, mock block `.route-card`) — name, "30 min · 3 laps · 9 Work
  segments" (`.route-head`) and a small profile.
- **`RouteProfile`** (`@quest/components`, mock block `.profile`, `.profile--lg`) — an SVG of the
  timeline. Each bar carries `data-kind`; work bars use the hatch pattern and each bar shows the
  kind's icon. The SVG has `role="img"` and a text alternative listing the segments.
- **`SegmentLegend`** (`@quest/components`, mock block `.segment-tag`) — icon and word per kind.
- **`NextRide`** (`quest`, provided on the lazy ride-flow parent route) — holds the next ride's
  route ID as a signal. Ride this route navigates to `/routes/:id/ride`, whose resolver sets it.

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
