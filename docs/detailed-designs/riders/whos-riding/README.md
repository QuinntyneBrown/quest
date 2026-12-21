# Who's riding

## Overview

Several people can ride on one device. Before a ride Quest asks who is riding, by name, and keeps
each rider's rides, bests, look, scenery and playlist apart. There are no accounts and no
passwords: a rider is a name on the device, and everything stays on the device.

**rider** — person named on the device, with an ID, a name, a look and a scenery choice

**current rider** — the rider whose rides, bests and choices every screen shows; kept on the device
between sessions

The feature is the riders subsystem's entry point. Every query in records, bests and video takes
the current rider's ID, which is how criterion 5 keeps riders apart.

## Description

- **`RiderStore`** (`@quest/api`, token `RIDER_STORE`) and **`IndexedDbRiderStore`**
  (`domain/riders/`, imported as `@quest/domain/riders`) — `list()`, `current` (signal),
  `restore()`, `add(name)`, `choose(id)`, `setLook(lookId)` and `setScenery(id)`. The current
  rider's ID is kept in the `meta` store under `currentRiderId`. `restore()` reads it from the
  device once; the guard and the riders page await it, and `current` is `null` until it has run.
  The store refuses with a `RiderStoreError` whose `code` is `not-found` or `no-rider`. It is
  bound in `app.config.ts`, because every page needs to know who is riding. It has its own
  folder, not `storage/`, so that the first screen does not import the ride and playlist stores
  with it (ADR 0002).
- **`validateRiderName(name, existing)`** (`domain/engine/`) — pure: trims the name, refuses it
  with `code: 'empty'` when empty, `'too-long'` over 30 characters and `'duplicate'` when it
  equals an existing name after lower-casing and removing spaces. A refusal also carries the
  name's length and, for a duplicate, the existing rider's name, which the messages use; `null`
  means the name is fine. `RiderStore.add` applies the same rule and refuses with the same codes,
  so no caller can add a name the dialog would refuse.
- **`riderGuard`** (`quest`) — on every route except `/riders` and the not-found
  page it routes to `/riders` while no rider is current, so no ride starts without one. A device
  whose storage cannot be read goes there too, and the riders page shows the `error` state.
- **`RidersPage`** (`quest`, route `/riders`) — the household as rider cards (mock `.rider-card`)
  and Add a rider, which opens **`AddRiderDialog`** (CDK Dialog, in `quest`'s `dialogs/`) with an
  inline error for each refusal code, as the mocks draw it; there is no separate summary, since
  the dialog has one field and focus returns to it with the error as its description. A
  duplicate offers "Pick Quinn instead", which makes that rider current. While the rider is
  saved the dialog is busy and cannot be dismissed. The dialog and the CDK are imported when Add
  a rider is pressed, not with the page. Its frame is `Dialog` (`qs-dialog`) and its field
  `TextField` (`qs-text-field`) in `@quest/components`. The cards are `RiderCard` (`button[qs-rider-card]`, the name as
  its content) with `RiderAvatar`; `RiderCardSkeleton` stands in while the device is read.
  Choosing a card makes that rider current and goes to the routes. The page holds its state in
  plain signals: `resource()` added 8 kB of the framework to the initial bundle. On this page the
  header shows the wordmark and fullscreen control where available, as the mock draws it.
- **`RiderSwitch`** (`@quest/components`, mock block `.rider-switch`) — in the header of every
  screen before a ride, showing the current rider and opening the riders page. The ride screen
  has no header, so the rider cannot be switched during a ride. `App` restores the current rider
  when Quest opens, so a page without the guard, such as not-found, shows who is riding too.
  Choosing a rider writes the current rider's ID and nothing else, and `setLook` and
  `setScenery` write the current rider's record only: that is what keeps riders apart here, and
  the rides, bests and playlist slices each key their own data by the rider's ID.
- **Text only** — names are bound with interpolation, never `innerHTML`.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Who's riding** (page, `/riders`): [`default`](../../../mocks/pages/riders/default.html), [`loading`](../../../mocks/pages/riders/loading.html), [`empty`](../../../mocks/pages/riders/empty.html), [`error`](../../../mocks/pages/riders/error.html), [`long`](../../../mocks/pages/riders/long.html), [`edge`](../../../mocks/pages/riders/edge.html). `empty` is a new device; `long` and `edge` cover many riders and long names.
- **Add a rider** (dialog): [`default`](../../../mocks/dialogs/add-rider/default.html), [`busy`](../../../mocks/dialogs/add-rider/busy.html), [`invalid`](../../../mocks/dialogs/add-rider/invalid.html), [`duplicate`](../../../mocks/dialogs/add-rider/duplicate.html), [`too-long`](../../../mocks/dialogs/add-rider/too-long.html). `invalid`, `duplicate` and `too-long` are the three refusals.
- **Routes** (page, `/`): [`default`](../../../mocks/pages/home/default.html), [`loading`](../../../mocks/pages/home/loading.html), [`error`](../../../mocks/pages/home/error.html), [`new-rider`](../../../mocks/pages/home/new-rider.html). The `.rider-switch` in the header; `new-rider` is a rider with no rides.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-030` | `L1-012` | **Who's riding.**<br>Riders are people named on the device. There are no passwords or accounts: a rider is a name, and everything stays on the device (L2-029).<br>1. Given Quest opens, when no rider has been chosen yet, then it asks who is riding before a ride can start, offering the riders already on the device and a way to add one.<br>2. Given the rider adds the name "Quinn", when it is saved, then Quinn is the current rider and is offered the next time Quest opens.<br>3. Given a name that is empty, longer than 30 characters, or the same as an existing rider's apart from capitals and spaces, when it is added, then it is refused with a message.<br>4. Given a current rider, when anyone looks at any screen before a ride, then it shows who is riding and lets them switch rider; during a ride the rider cannot be switched.<br>5. Given two riders, when one rides, then the ride, its work energy and any new best are kept for that rider only, and the other's history, bests, look (L2-018) and playlist (L2-022) do not change.<br>6. Given a rider's name holds markup, when it is shown, then it is shown as text. |

## Diagrams

### System context

Riders are names on the device; there is no account system.

![C4 system context: who's riding](diagrams/c4-context.png)

### Containers

The riders live in IndexedDB through `@quest/domain`; the pages, the guard and the dialog are in `quest`.

![C4 container view: who's riding](diagrams/c4-container.png)

### Components

The guard and every page read `RIDER_STORE.current`; the store validates each new name with a pure helper.

![C4 component view: who's riding](diagrams/c4-component.png)

### Class structure

Refusals carry a code that the dialog branches on, with its own message per code.

![Class diagram: who's riding](diagrams/class-structure.png)

### Behaviour — ask who is riding and add a rider

With no current rider Quest asks first; a new name is validated, saved and made current, and is offered next time (L2-030 AC1 to AC3).

![Sequence diagram: ask who is riding and add a rider](diagrams/sequence-add-rider.png)
