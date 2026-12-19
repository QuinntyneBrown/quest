# Ride history and progress

## Overview

Riders look back: at every ride they have taken, newest first, and at how their work energy on
one route has moved over time. Both views list the current rider's rides only; other riders on
the same device never appear in them.

**ride history** — list of the current rider's rides with date, route, duration and output

**progress** — the work energy of each of the rider's finished rides on one route, in date order,
with the best marked

This feature carries L2-014 AC3 (the history list) and L2-017. Saving the rides is record-a-ride;
which ride is best is personal-best.

## Description

- **`HistoryPage`** (`quest`, route `/history`) — `RIDE_STORE.list(currentRider.id)`, which
  returns that rider's closed rides newest first, rendered as history rows in an `ol.history`.
  The lede counts them. A route filter of `qs-chip` buttons, one pressed, narrows the list and
  shows the mock's `no-results` state when nothing matches; `empty`, `loading` (skeleton rows)
  and `error` are the mocks' too. A ride on a route that no longer ships is listed under its
  route ID.
- **`HistoryRow`** (`@quest/components`, mock block `.history-row`) — a link to that ride's
  summary (`/rides/:id`) with the route name, when it was ridden, duration, output and work
  energy in kJ to one decimal, and an "Ended early" `qs-tag` for an early end. The PB tag joins
  with personal-best.
- **`formatRideDate`** (`domain/rides/`) — "Today, 07:08", "Yesterday, 07:08", "Mon, 18:55" for
  the six days before today, then "Tue 8 Apr, 07:12", with the year when it is not this one, in
  the device's own time and by calendar days.
- **Your rides on this route** (`quest`, a section of `RouteDetailsPage` under "Your best") —
  the rider's closed rides on the route from the `byRiderRoute` index
  (`RIDE_STORE.listOnRoute`), oldest to newest, as a trend chart and a list: each ride's day,
  its work energy, and a PB or Ended early tag. The same read gives the page its best
  (`bestOf`). Only the latest 20 rides are shown, with "The latest 20 of N rides." under the
  list, so the page stays light however often a route is ridden. A rider with no rides on the
  route sees no section.
- **`WorkTrend`** (`@quest/components`, mock block `.trend`) and **`workTrend(rides)`**
  (`domain/rides/`) — SVG of work energy by ride, evenly spaced in order. The scale is taken
  from rides that count; an ended-early ride sits on the floor, drawn hollow and off the line.
  The best carries a larger dot and a "PB" label, and the chart's text alternative lists every
  ride.
- **Rider scope** — both queries take the current rider's ID; there is no query across riders
  here.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Ride history** (page, `/history`): [`default`](../../../mocks/pages/history/default.html), [`loading`](../../../mocks/pages/history/loading.html), [`empty`](../../../mocks/pages/history/empty.html), [`error`](../../../mocks/pages/history/error.html), [`no-results`](../../../mocks/pages/history/no-results.html), [`long`](../../../mocks/pages/history/long.html). Newest first; `no-results` is a route filter with no match.
- **Route details** (page, `/routes/:id`): [`default`](../../../mocks/pages/route/default.html), [`loading`](../../../mocks/pages/route/loading.html), [`empty`](../../../mocks/pages/route/empty.html), [`error`](../../../mocks/pages/route/error.html), [`not-ridden`](../../../mocks/pages/route/not-ridden.html), [`first-place`](../../../mocks/pages/route/first-place.html), [`long`](../../../mocks/pages/route/long.html). "Your rides on this route" (`.trend` and `.ride-list`) with the best marked PB.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-014` | `L1-005` | **Keep rides on the device.**<br>1. Given the device has no network, when a ride ends, then its record is saved on the device and is listed after Quest is closed and opened again.<br>2. Given a ride in progress, when the page is reloaded or closed, then the samples up to that moment are kept and the ride appears as ended early.<br>3. Given saved rides, when the rider opens their ride history, then it lists only the current rider's rides, each with its date, its route, its duration and its output, newest first. |
| `L2-017` | `L1-006` | **Progress over time.**<br>1. Given several finished rides by the current rider on a route, when they open that route's history, then it shows each ride's work energy in order of date, with the best marked. |

## Diagrams

### System context

The rider reads their own rides on the device.

![C4 system context: ride history and progress](diagrams/c4-context.png)

### Containers

The pages in `quest` query IndexedDB through `@quest/domain` and render `@quest/components` rows and charts.

![C4 container view: ride history and progress](diagrams/c4-container.png)

### Components

Both views query by the current rider's ID; the route view asks `BestBook` which ride to mark.

![C4 component view: ride history and progress](diagrams/c4-component.png)

### Class structure

The store gains `listOnRoute` for the `byRiderRoute` index; the components take records as inputs.

![Class diagram: ride history and progress](diagrams/class-structure.png)

### Behaviour — open the ride history and a route's progress

The history lists the current rider's rides newest first (L2-014 AC3); a route's view shows work energy by date with the best marked (L2-017).

![Sequence diagram: open the ride history and a route's progress](diagrams/sequence-history.png)
