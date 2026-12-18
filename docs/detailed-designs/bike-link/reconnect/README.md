# Reconnect on its own

## Overview

A Bluetooth link can drop in the middle of a ride: the bike sleeps, the tablet moves out of
range or the radio hiccups. Quest then pauses the ride clock and reconnects to the same bike on
its own, without asking the rider to pick it again. This feature covers that recovery, its
60-second limit and what the rider can do when it fails.

**reconnect window** — 60 seconds during which Quest retries the same bike without the picker

**reconnect attempt** — one call to `gatt.connect()` on the remembered `BluetoothDevice`, followed
by the start-up exchange of connect-bike

The feature belongs to the bike-link subsystem and works with the ride engine (run-a-ride): the
engine pauses while `ble` is `reconnecting` and resumes when it is `connected` again.

## Description

- **`ReconnectPolicy`** (`domain/bluetooth/`) — schedules attempts on the `Clock` with a back-off
  of 1, 2, 4 and then 5 seconds between attempts, until an attempt succeeds or the 60-second
  window closes. It is pure and unit-tested with the fake clock.
- **`WebBluetoothBikeLink`** — on `gattserverdisconnected` during a ride it sets `ble` to
  `reconnecting` and runs the policy against the remembered device, so the picker never opens.
  On success it reruns the start-up exchange and sets `ble` to `connected`; on timeout it sets
  `ble` to `disconnected` and refuses with `BikeLinkError('lost')`.
- **`RideEngine`** (`domain/engine/`) — watches `ble`. On `reconnecting` it pauses the ride clock;
  on `connected` it resends the current target resistance through `ResistanceController` and
  resumes from the paused second.
- **`ReconnectDialog`** (`quest`) — CDK Dialog over the ride screen in the mock's `busy` state
  while `ble` is `reconnecting`, with the seconds left. On `lost` it shows the `failed` state with
  Try again (`BikeLink.reconnect()`, a fresh window) and End ride, which keeps the ride as
  recorded so far through `RideEngine.end({ early: true })`.
- **`RideNotice`** (`@quest/components`, mock `ride-notice`) — the `success` notice "Bike back" in
  the ride's live region.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Reconnecting to the bike** (dialog): [`default`](../../../mocks/dialogs/reconnect/default.html), [`busy`](../../../mocks/dialogs/reconnect/busy.html), [`success`](../../../mocks/dialogs/reconnect/success.html), [`failed`](../../../mocks/dialogs/reconnect/failed.html). `busy` is the 60-second attempt; `failed` offers Try again and End ride.
- **Ride notice** (notification): [`info`](../../../mocks/notifications/ride-notice/info.html), [`success`](../../../mocks/notifications/ride-notice/success.html), [`warning`](../../../mocks/notifications/ride-notice/warning.html), [`danger`](../../../mocks/notifications/ride-notice/danger.html). `success` says the bike is back.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-003` | `L1-001` | **Reconnect on its own.**<br>1. Given a ride in progress, when the bike disconnects, then `ble` becomes reconnecting, the ride clock pauses, and Quest tries to reconnect to the same bike without the picker.<br>2. Given Quest is reconnecting, when the bike comes back within 60 seconds, then `ble` becomes connected, Quest sends the current target resistance again, and the ride clock resumes from where it paused.<br>3. Given Quest is reconnecting, when 60 seconds pass without the bike, then `ble` becomes disconnected and the rider can try again or end the ride, which is kept as recorded so far (L2-018). |

## Diagrams

### System context

Quest recovers its link to the same bike without the rider's help.

![C4 system context: reconnect on its own](diagrams/c4-context.png)

### Containers

Recovery runs in `@quest/domain`; the `quest` application shows the dialog and the notice.

![C4 container view: reconnect on its own](diagrams/c4-container.png)

### Components

`WebBluetoothBikeLink` retries through `ReconnectPolicy`; `RideEngine` reacts to `ble` so the clock pauses and resumes in one place.

![C4 component view: reconnect on its own](diagrams/c4-component.png)

### Class structure

The policy is a pure helper owned by the link. The engine and the dialog depend on contracts and on `BleState` only.

![Class diagram: reconnect on its own](diagrams/class-structure.png)

### Behaviour — reconnect during a ride

The bike drops mid-ride. The clock pauses and Quest retries the same device; it either comes back within 60 seconds and the ride resumes with the target resistance sent again, or the window closes and the rider chooses (L2-003).

![Sequence diagram: reconnect during a ride](diagrams/sequence-reconnect.png)
