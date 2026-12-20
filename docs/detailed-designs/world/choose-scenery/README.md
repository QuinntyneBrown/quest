# Choose a scenery

## Overview

A scenery is the place the rider rides through: a lakeside path, an alpine road, a coast. It is
chosen apart from the route and changes nothing about the workout. The same route ridden in two
sceneries sends the same target resistance at every second and has the same length and laps.

**scenery** — 3D place with a looping path, shipped with the app, with a name, a place name and a
thumbnail

**scenery choice** — the scenery ID kept on the device for each rider, used by the next ride

The feature belongs to the world subsystem, but it loads no 3D: the scenery list shows thumbnails
only, so Three.js stays out of the bundle until the ride screen opens (ride-scene).

## Description

- **`Scenery`** (`@quest/api`) — `id`, `name`, `place` (a line for its card), `picture` (the
  thumbnail in words) and `thumbnail`. The list ships as `public/scenery/index.json` with its
  six thumbnails beside it; the first in the list is the one a new rider gets. `assetsUrl`
  joins with the first 3D scenery.
- **`SceneryCatalog`** (`@quest/api`, token `SCENERY_CATALOG`) and **`HttpSceneryCatalog`**
  (`domain/scenery/`) — read the list from the same origin, once for the session. A list that
  cannot be read, is empty, repeats an ID, or holds a thumbnail that is not a plain file under
  `scenery/` is refused whole with `SceneryError('unavailable')`. It is bound on the lazy parent
  route of the rider's pages.
- **`resolveScenery(rider, list)`** (`domain/scenery/`) — pure helper: the rider's last choice if
  it is still in the list, otherwise the first scenery.
- **`NextRide.scenery`** (`quest`) — the next ride's scenery, from `resolveScenery` over the
  current rider and the list, so it follows the rider's choice as they make it. A list that
  cannot be read leaves the ride with no scenery to show; it never stops a ride.
- **`SceneryPage`** (`quest`, route `/routes/:id/ride/scenery`, inside the ride flow so the bike
  stays connected) — renders the list as option cards in a `fieldset`. Choosing one calls
  `RIDER_STORE.setScenery(id)` at once and says "<name> chosen. Remembered for your next
  ride."; Done and the back link return to ride setup. `loading` and `error` are the mocks'.
- **`OptionCard`** (`@quest/components`, mock block `.option`) — a radio button drawn as a card
  with a picture, a title and a line of text, as the mock draws it; the cards of one group are
  one Tab stop and the arrow keys move between them. The chosen card has a check mark and a
  heavier edge.
- **Ride setup** — the scenery's picture, its name and Change, above the route; the line under
  Start ride names the route, the scenery and the length.
- **The ride** — `RideFlow` binds `RIDE_SCENERY`, the ID of the next ride's scenery, which the
  recorder reads when the ride starts and writes into the record. Until the 3D scene is built
  the ride screen shows the scenery's thumbnail, dimmed, behind the cockpit, and the summary
  shows it behind a hero that is not a new best and names it in the line under the chart.
- **`RideEngine`** takes the route alone. Nothing in the engine, the resistance controller or
  the timeline reads the scenery, so resistance, length and laps cannot depend on it; an
  acceptance test rides one route in two sceneries and compares them.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Choose a scenery** (page, `/ride/scenery`): [`default`](../../../mocks/pages/scenery/default.html), [`loading`](../../../mocks/pages/scenery/loading.html), [`error`](../../../mocks/pages/scenery/error.html). Six sceneries as `.option` cards; the chosen one carries `aria-pressed="true"`.
- **Ride setup** (page, `/routes/:id/ride`): [`default`](../../../mocks/pages/setup/default.html), [`disconnected`](../../../mocks/pages/setup/disconnected.html), [`connecting`](../../../mocks/pages/setup/connecting.html), [`loading`](../../../mocks/pages/setup/loading.html), [`error`](../../../mocks/pages/setup/error.html), [`offline`](../../../mocks/pages/setup/offline.html), [`empty-playlist`](../../../mocks/pages/setup/empty-playlist.html), [`unsupported`](../../../mocks/pages/setup/unsupported.html). `.scenery-hero` shows the scenery of the next ride.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-007` | `L1-003` | **Choose a scenery.**<br>1. Given any route, when the rider chooses a scenery from the scenery list, then the next ride uses that scenery with that route.<br>2. Given the same route ridden with two different sceneries, when the two rides are compared, then the target resistance sent at every second, the length and the laps are the same.<br>3. Given the rider has not chosen a scenery, when a ride starts, then the last scenery they chose is used, or the first in the list if they have never chosen one. |

## Diagrams

### System context

The rider chooses a scenery inside Quest; the choice stays on the device.

![C4 system context: choose a scenery](diagrams/c4-context.png)

### Containers

The list is a static asset; the choice is kept per rider in IndexedDB through `@quest/domain`.

![C4 container view: choose a scenery](diagrams/c4-container.png)

### Components

The page writes the choice through `RIDER_STORE`; setup resolves the scenery of the next ride with a pure helper.

![C4 component view: choose a scenery](diagrams/c4-component.png)

### Class structure

The engine receives the scenery but hands it to the renderer only, which is why two sceneries give the same resistance.

![Class diagram: choose a scenery](diagrams/class-structure.png)

### Behaviour — choose a scenery for the next ride

The rider picks a scenery; the choice is kept for that rider and used by the next ride (L2-007 AC1, AC3). The engine never reads it (L2-007 AC2).

![Sequence diagram: choose a scenery for the next ride](diagrams/sequence-choose.png)

The choice status and Done follow the cards in document flow. A pinned bar covered
the centre of the last row at tablet sizes, preventing a direct tap (L2-026).
