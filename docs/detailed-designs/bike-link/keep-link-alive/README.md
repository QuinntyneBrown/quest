# Keep the link alive

## Overview

The Echelon bike drops a Bluetooth link that falls silent. Quest therefore sends one keepalive
frame (`A0`) each second while a bike is connected. This feature covers that heartbeat and the
release of everything the link holds when the rider leaves the ride or closes Quest.

**keepalive** — `A0` frame written to the bike once per second to hold the link open

**fake clock** — test double of the `Clock` contract that advances time on demand, so unit tests
never sleep

The heartbeat belongs to the bike-link subsystem and starts as soon as connect-bike reports
`ble` as `connected`. Releasing it is part of Quest's memory rule: whatever the link acquires,
it gives back when its owner is destroyed.

## Description

- **`Clock`** (`@quest/api`, token `CLOCK`) — contract for time: `now()` and `every(ms, fn)`,
  which returns a cancel function. The app binds `SystemClock` in `app.config.ts`; unit tests
  use `FakeClock`, whose `advance(ms)` runs the timers that fall due in time order and whose
  `pending` count proves a timer was released. Both are in `domain/clock/`.
- **`KeepaliveTimer`** (`domain/bluetooth/`) — starts `clock.every(1000, …)` when `ble` becomes
  `connected` and writes `FrameEncoder.keepalive()` on each tick. It stops when `ble` leaves
  `connected`, so no keepalive is queued against a dead link.
- **`WebBluetoothBikeLink.disconnect()`** — cancels the timer, calls `stopNotifications()`,
  removes the `characteristicvaluechanged` and `gattserverdisconnected` listeners through one
  `AbortController` signal and disconnects GATT.
- **`BikeSession`** (`quest`) — route-scoped owner of the link for the ride flow. It is provided on
  the lazy `/routes/:id/ride` parent route; its `DestroyRef` calls `disconnect()` when the rider
  leaves the flow. A `pagehide` listener on the same signal does the same when Quest closes.

Writes are serialized: a keepalive never interleaves with a set-resistance write, because the
link queues every write through one promise chain.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

The keepalive has no screen of its own. The link state it protects shows on the bike card of the [ride setup](../../../mocks/pages/setup/default.html) mock and as the `.ble` indicator of the [ride](../../../mocks/pages/ride/default.html) mock.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-002` | `L1-001` | **Keep the link alive.**<br>1. Given a connected bike, when each second passes on the clock, then Quest sends one keepalive frame to the bike.<br>2. Given a connected bike, when the rider leaves the ride or closes Quest, then the keepalive stops and every Bluetooth notification listener is removed. |

## Diagrams

### System context

Quest keeps its Bluetooth link to the bike open while the rider rides.

![C4 system context: keep the link alive](diagrams/c4-context.png)

### Containers

The heartbeat lives entirely in `@quest/domain`, behind the `BikeLink` and `Clock` contracts of `@quest/api`.

![C4 container view: keep the link alive](diagrams/c4-container.png)

### Components

`KeepaliveTimer` ticks on the `CLOCK` token and writes through the link's single write queue; `BikeSession` ends it when the ride flow is destroyed.

![C4 component view: keep the link alive](diagrams/c4-component.png)

### Class structure

The link owns its timer by composition, so disconnecting the link always stops the timer. Tests swap `SystemClock` for `FakeClock`.

![Class diagram: keep the link alive](diagrams/class-structure.png)

### Behaviour — send the keepalive and release it

Once `ble` is connected the timer writes one `A0` a second (L2-002 AC1). When the ride flow is destroyed or the page hides, the link stops the timer and removes every listener (L2-002 AC2).

![Sequence diagram: send the keepalive and release it](diagrams/sequence-heartbeat.png)
