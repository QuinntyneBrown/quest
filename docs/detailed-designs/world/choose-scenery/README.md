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

- **`Scenery`** (`@quest/api`) — `id`, `name`, `place`, `thumbnail` and `assetsUrl`. The list
  ships as `public/scenery/index.json`.
- **`SceneryCatalog`** (`@quest/api`, token `SCENERY_CATALOG`) and **`HttpSceneryCatalog`**
  (`domain/storage/`) — read the list from the same origin.
- **`SceneryPage`** (`quest`, route `/ride/scenery`) — renders the list as option cards. Choosing
  one calls `RIDER_STORE.setScenery(id)` and returns to ride setup.
- **`OptionCard`** (`@quest/components`, mock block `.option`) — a toggle button with an image,
  a name and `aria-pressed`.
- **`resolveScenery(rider, list)`** (`domain/engine/`) — pure helper: the rider's last choice if it
  is still in the list, otherwise the first scenery.
- **`RideEngine`** takes the route and the scenery as separate inputs. Nothing in the engine reads
  the scenery, so resistance, length and laps cannot depend on it; the scenery goes to the
  renderer only.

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
