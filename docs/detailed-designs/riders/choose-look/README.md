# Choose the rider's look

## Overview

Each rider chooses the figure that rides for them on screen, from a set that differs in build,
height and gear such as helmet colour. The choice is kept for that rider and used by every later
ride. It changes only how the rider looks: the target resistance, the power model and the work
energy rules are the same whichever look is chosen.

**look** — one figure of the set: a build, a height and gear colours, with a text name such as
"Tall, red helmet"

## Description

- **`Look`** (`@quest/api`) — `id`, `name` (the look in words, which is its text name),
  `height` (`tall` or `short`), `build` (`muscular` or `slim`) and the `helmet` and `kit`
  colours. The eight looks ship as `public/looks.json`; the first is the one a new rider has.
- **`LookCatalog`** (`@quest/api`, token `LOOK_CATALOG`) and **`HttpLookCatalog`**
  (`domain/looks/`) — read the file from the same origin, once for the session. A file that
  cannot be read, is empty, repeats an ID or holds anything that is not a look is refused whole
  with `LookError('unavailable')`; a colour must be a six-digit hex colour, since it is put into
  a drawing. **`resolveLook(rider, looks)`** gives the rider's look, or the first.
- **`LookPage`** (`quest`, route `/routes/:id/ride/look`, inside the ride flow) — the looks as
  option cards in a `fieldset`, each a `RiderFigure` with the look's name under it and as the
  radio button's `aria-label`. Choosing one calls `RIDER_STORE.setLook(id)` at once and says
  "<name>. Saved for <rider>."; if it cannot be kept, an alert says so with Try again and the
  status reads "Not saved yet." Done and the back link return to ride setup.
- **`RiderFigure`** (`@quest/components`, mock block `.rider-figure`) — the rider on their bike
  as SVG with `aria-hidden`, drawn from a look: two sets of coordinates for the height, two
  sets of stroke widths for the build, the helmet and frame in one colour and the kit in the
  other.
- **`RiderAvatar`** (`@quest/components`) — the 2D portrait, which now takes the look's `helmet`
  and `kit` colours. The riders page and the leaderboard pass them; ride setup shows the figure
  and the look's name in a Look panel beside the route.
- **`RiderFigure` in 3D** (`@quest/world`, ride-scene) — builds the 3D figure from the same
  `Look`; it joins with that slice.
- **Isolation** — `RideEngine`, `PowerModel` and `WorkEnergyMeter` take no look. An acceptance
  test rides one route with two looks and compares the targets sent and the work energy.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Choose your look** (page, `/ride/look`): [`default`](../../../mocks/pages/look/default.html), [`loading`](../../../mocks/pages/look/loading.html), [`error`](../../../mocks/pages/look/error.html). Eight looks as `.option-grid--look` cards, each with a text name.
- **Ride setup** (page, `/routes/:id/ride`): [`default`](../../../mocks/pages/setup/default.html), [`disconnected`](../../../mocks/pages/setup/disconnected.html), [`connecting`](../../../mocks/pages/setup/connecting.html), [`loading`](../../../mocks/pages/setup/loading.html), [`error`](../../../mocks/pages/setup/error.html), [`offline`](../../../mocks/pages/setup/offline.html), [`empty-playlist`](../../../mocks/pages/setup/empty-playlist.html), [`unsupported`](../../../mocks/pages/setup/unsupported.html). The chosen look on the setup screen.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-018` | `L1-007` | **Choose the rider.**<br>1. Given the rider list, when the rider opens it, then each choice shows a rider who differs from the others in build, height or gear such as helmet colour, and has a text name for screen readers.<br>2. Given the rider chooses one, when the next ride starts, then that rider is shown, and the choice is kept on the device for that rider's later rides.<br>3. Given the same route ridden with two different riders, when the two rides are compared, then the target resistance, the power model and the work energy rules are the same. |

## Diagrams

### System context

The rider chooses a look in Quest; it stays on the device with the rider.

![C4 system context: choose the rider's look](diagrams/c4-context.png)

### Containers

The looks are a static file; the choice is written to the rider in IndexedDB.

![C4 container view: choose the rider's look](diagrams/c4-container.png)

### Components

The page writes through `RIDER_STORE`; the scene reads the same look to build the 3D figure.

![C4 component view: choose the rider's look](diagrams/c4-component.png)

### Class structure

A rider references a look by ID; nothing in the ride's rules references either.

![Class diagram: choose the rider's look](diagrams/class-structure.png)

### Behaviour — choose a look

Each look has a text name; the choice is kept for the rider and shown on the next ride, and no ride rule reads it (L2-018).

![Sequence diagram: choose a look](diagrams/sequence-choose.png)

The choice status and Done follow the cards in document flow. A pinned bar covered
the centre of the last row at tablet sizes, preventing a direct tap (L2-026).
