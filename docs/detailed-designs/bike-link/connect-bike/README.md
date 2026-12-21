# Connect the bike

## Overview

Quest drives a smart bike over Bluetooth Low Energy from Chrome or Edge. Before any ride the
rider pairs Quest with the bike through the browser's own device picker. This feature covers that
first connection: detecting Web Bluetooth, opening the picker, opening the GATT link, running the
bike's start-up exchange and showing the bike as connected.

**`ble`** — link state between Quest and the bike: `disconnected`, `connecting`, `connected`
or `reconnecting`

**Echelon protocol** — framed byte messages the bike exchanges over one write characteristic and
one notify characteristic, described in `docs/protocol/`

**resistance range** — lowest and highest resistance level the bike reports in reply to the `A3`
request

The feature sits at the bottom of the bike-link subsystem. Keeping the link alive
(keep-link-alive), reconnecting (reconnect) and sending the target resistance
(send-target-resistance) build on the link it opens. Nothing outside `domain`'s `bluetooth/`
folder touches `navigator.bluetooth`; every other part sees the `BikeLink` contract only.

## Description

The shared Playwright fixture installs a fake before navigation. A spec explicitly offers a bike or cancels the next picker. Writes are copied in order. Only subscribed, connected clients receive D1 and D2 frames. A dropped link clears subscriptions. The guard reports unexpected calls even when the application handles their rejection.

- **`BikeLink`** (`@quest/api`) — contract for the link and its injection token `BIKE_LINK`. It
  exposes `ble`, `bikeName`, `range`, `resistance` and `cadence` as read-only signals and
  refuses with a `BikeLinkError` whose `code` is `unsupported`, `cancelled`, `failed` or `lost`.
- **`WebBluetoothBikeLink`** (`domain/bluetooth/`) — the real implementation. `connect()` calls
  `navigator.bluetooth.requestDevice` with alternative filters for the Echelon control service
  `0bf669f1-45f2-11e7-9598-0800200c9a66` or the advertised name prefix `ECH`.
  An EX-3 can advertise only the sibling service ending in f0 in the first group.
  Following Ride One, request the control service in optionalServices for a name match.
  Quest still requires the Echelon service after selection. It connects GATT, subscribes to the notify
  characteristic and runs the start-up exchange: `A1` device info, `A3` resistance range, then
  `B0` start data stream, at least 300 ms apart on the `Clock`. `ble` becomes `connected` once
  the `A3` reply sets `range`. The packet capture holds no `A3` reply, so a bike that has not
  answered within 2 seconds is taken to have the range 1 to 32 and connects all the same: a
  rider is never locked out by a reply whose layout is not yet confirmed on hardware.
  `bikeName` is set as soon as the bike is picked, so the dialog can say which bike it is
  connecting to; a bike without a name is "Bike". Every write goes through one promise queue.
  `setTargetResistance` keeps the level within `range`. The link takes `navigator.bluetooth`
  through a function, so its unit tests give it a bike of their own on the fake clock.
- **`SimulatedBikeLink`** (`domain/bluetooth/`) — implementation bound when the app opens with
  `?simulate`. It answers the same exchange from a model of the bike so every feature runs end
  to end without hardware. The model, **`SimulatedBike`**, reads the written frames with
  `CommandDecoder` and notifies `D1`, `D2` and the `A3` reply built by `BikeFrameEncoder` (both in
  `protocol/bike-side.ts`), so the simulated link runs through the same bytes as the real one.
  Its range is 1 to 32, it clamps a target resistance as a bike does, a test sets its `cadence`
  and `drop()` and `comeBack()` take it out of range and back.
- **`provideBikeLink()`** (`domain/bluetooth/`) — binds `BIKE_LINK` on the lazy route of the ride
  flow, never in the root: the simulated link when Quest was opened with `?simulate`.
- **`FrameEncoder`** and **`FrameDecoder`** (`domain/protocol/`) — build and parse frames:
  marker `F0`, frame type, payload length, payload and checksum. The decoder identifies a frame
  by marker, type and total length, as `docs/protocol/echelon-ble-frames.md` sets out, and
  returns a `BikeFrame` (`workout`, `resistance` or `range`) or `null`; it never throws. The
  frame types live in `protocol/frame.ts`, so nothing outside `protocol/` knows a command byte.
  The `A3` reply is not in the packet capture; its layout is reported, not captured, until the
  hardware smoke test confirms it.
- **`BluetoothSupport`** (`@quest/api`, token `BLUETOOTH_SUPPORT`) and
  **`NavigatorBluetoothSupport`** (`domain/bluetooth/support/`, imported as
  `@quest/domain/bluetooth/support`) — `available()` reports whether `navigator.bluetooth` and
  its `requestDevice` exist. It has its own entry point so that the first screen can ask without
  loading the bike link (ADR 0002).
- **Unsupported browser** — there is no separate page and no redirect, as the mock draws it:
  `App` shows a `Banner` under the header on every page, "Quest needs Chrome or Edge to connect
  to your bike", and the rider can still look at routes, ride history and the playlist. Ride
  setup shows its `unsupported` state and no screen offers Connect.
- **`RideSetupPage`** (`quest`) — shows the bike card (mock block `.bike-status`) and the Connect
  button. It opens **`ConnectBikeDialog`**, which calls `BikeLink.connect()` and shows the
  `picker`, `busy`, `success`, `cancelled` and `failed` states of the mock. Connect, Try again
  and Done are one button, so focus stays put as the dialog changes; the success state closes on
  its own after 1.5 seconds on the `Clock`. While the bike is being connected the dialog cannot
  be dismissed. Dialogs are opened through `openDialog` (`quest`, `dialogs/`), which imports the
  dialog and the CDK when asked and passes the page's injector, so the dialog sees the route's
  `BIKE_LINK`. Until the route, scenery, look and playlist slices add their panels, the page
  holds the Bike panel alone.
- **`provideBikeLink()`** binds `SimulatedBikeLink` with `?simulate` and `WebBluetoothBikeLink`
  otherwise; `isSimulated()` lets the page offer Connect for the simulated bike in any browser.
- **`BikeStatus`** (`@quest/components`, selector `qs-bike-status`) — presentation of the link
  state, inside a dark `Panel`; `Alert` and `InlineStatus` carry the dialog's notices. The bike's name is bound with text interpolation only, never `innerHTML`, so a name such
  as `<b>x</b>` stays literal text.

The bike's name, the error codes and the `ble` values are data. A cancelled picker leaves `ble`
at `disconnected` and the page says no bike was connected, with Connect still offered.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Ride setup** (page, `/routes/:id/ride`): [`default`](../../../mocks/pages/setup/default.html), [`disconnected`](../../../mocks/pages/setup/disconnected.html), [`connecting`](../../../mocks/pages/setup/connecting.html), [`loading`](../../../mocks/pages/setup/loading.html), [`error`](../../../mocks/pages/setup/error.html), [`offline`](../../../mocks/pages/setup/offline.html), [`empty-playlist`](../../../mocks/pages/setup/empty-playlist.html), [`unsupported`](../../../mocks/pages/setup/unsupported.html). Connect sits on the bike card; Start ride is disabled until `ble` is connected.
- **Connect your bike** (dialog): [`default`](../../../mocks/dialogs/connect-bike/default.html), [`picker`](../../../mocks/dialogs/connect-bike/picker.html), [`busy`](../../../mocks/dialogs/connect-bike/busy.html), [`success`](../../../mocks/dialogs/connect-bike/success.html), [`cancelled`](../../../mocks/dialogs/connect-bike/cancelled.html), [`failed`](../../../mocks/dialogs/connect-bike/failed.html). `picker` shows the browser's own chooser, which Quest does not draw.
- **Unsupported browser** (page, `/`): [`default`](../../../mocks/pages/unsupported/default.html).

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-001` | `L1-001` | **Connect to the bike.**<br>The rider connects Quest to a supported smart bike (an Echelon bike, as described in `docs/protocol/`) through the browser's Bluetooth device picker. Nothing outside the `bluetooth/` folder of `domain` touches `navigator.bluetooth`.<br>1. Given Quest is open in Chrome or Edge and no bike is connected, when the rider chooses Connect and picks a bike in the picker, then the link state `ble` becomes connected, Quest requests the bike's resistance range, and Quest shows the bike's name as text.<br>2. Given the picker is open, when the rider cancels it, then `ble` stays disconnected and Quest shows that no bike was connected, with Connect still available.<br>3. Given a browser without Web Bluetooth, when Quest opens, then it shows that the ride needs Chrome or Edge, and offers no Connect.<br>4. Given the bike's name holds markup such as `<b>x</b>`, when Quest shows it, then the name is shown as literal text and no element is created from it. |

## Diagrams

### System context

The rider uses Quest in Chrome or Edge; Quest talks to the Echelon bike over Bluetooth LE through the browser.

![C4 system context: connect the bike](diagrams/c4-context.png)

### Containers

The `quest` application renders the setup page and the dialog; `@quest/domain` owns the Bluetooth link behind the `@quest/api` contract.

![C4 container view: connect the bike](diagrams/c4-container.png)

### Components

The dialog depends on the `BIKE_LINK` token only. `WebBluetoothBikeLink` and `SimulatedBikeLink` both implement it; the codec builds every frame.

![C4 component view: connect the bike](diagrams/c4-component.png)

### Class structure

`BikeLink` is the contract; its two implementations share the codec, and every refusal carries a `BikeLinkError` code that the dialog branches on.

![Class diagram: connect the bike](diagrams/class-structure.png)

### Behaviour — connect to the bike

The rider chooses Connect, picks the bike in the browser picker and Quest runs the start-up exchange. A cancelled picker or a failed exchange leaves `ble` at `disconnected` (L2-001 AC2).

![Sequence diagram: connect to the bike](diagrams/sequence-connect.png)

### Behaviour — open Quest without Web Bluetooth

`App` asks `BluetoothSupport` when Quest opens and, without Web Bluetooth, shows the banner on every page; nothing is redirected and no Connect is offered. The diagram below predates the mock's banner and still draws a redirect.

![Sequence diagram: open quest without web bluetooth](diagrams/sequence-unsupported.png)

## Deliberate disconnect (006, L2-039, L2-011)

Setup calls BikeLink.disconnect directly. The existing ble signal removes Start eligibility. While paused, use the lazy end dialog with disconnect data and focus Keep riding. Dismiss returns to the pause sheet without advancing time.

![Disconnect during a ride](diagrams/sequence-disconnect.png)

The existing save failure sheet remains available if storage refuses the record. A failed final write must still allow disconnection.
