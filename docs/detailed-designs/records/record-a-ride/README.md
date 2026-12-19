# Record a ride on the device

## Overview

Every ride is recorded on the device, second by second, and kept without a network. Nothing about
a ride leaves the device. A ride cut short by a reload or a closed tab is not lost: the samples
written up to that moment stay, and the ride is listed as ended early.

**sample** — one second of a ride: elapsed time, lap, segment, cadence, reported resistance,
target resistance and estimated power

**ride record** — the ride's summary: route, scenery, rider, start time, duration, laps finished,
average and maximum power and cadence, output in kJ, work energy, intensity log and whether it
ended early

**output** — total energy of the ride in kJ, the sum of every second's estimated power

This feature belongs to the records subsystem and is the store that ride-history, ride-summary,
personal-best, ahead-or-behind and leaderboard read.

## Description

- **`QuestDb`** (`domain/storage/`) — IndexedDB database `quest`, version 1, with the object stores
  `riders`, `rides` (key `id`, indexes `byRider` and `byRiderRoute`), `samples` (key
  `[rideId, t]`), `playlists` and `meta`. It opens on first use and closes when the app's
  injector is destroyed. `riders` is keyed by `id`, `playlists` by `riderId` and `meta` by `key`;
  `byRider` indexes `riderId` and `byRiderRoute` indexes `[riderId, routeId]`. The upgrade
  applies each version's changes in order from the version the device has, starting at 0. The
  stores in `storage/` work through `QuestDb.run(stores, mode, work)`, one transaction that
  resolves when it completes and rejects, undone, when any part fails; nothing else touches
  `indexedDB`. It closes on `versionchange` so a newer Quest in another tab is not blocked. Unit
  tests run against `fake-indexeddb`, replaced before each test so each starts empty.
- **`RideStore`** (`@quest/api`, token `RIDE_STORE`) and **`IndexedDbRideStore`**
  (`domain/rides/`, imported as `@quest/domain/rides`) — `open(start)`, `append(rideId, sample)`,
  `close(rideId, summary)`, `get(id)`, `samples(id)`, `recoverOpen(isLive)` and `list(riderId)`,
  a rider's closed rides from the `byRider` index, newest first. A ride is `open` with no summary until it is `closed` with
  one. `append` and `close` check, in the same transaction, that the ride exists and is open,
  and refuse with a `RideStoreError` whose `code` is `not-found` or `closed`. It is bound on the
  lazy parent route of the rider's pages. It has its own folder, not `storage/`, so that a page
  loads only the stores it uses (ADR 0002).
- **`RideRecorder`** (`domain/rides/`) — follows the ride from its first second. When the ride
  starts it opens the record with the rider, the route, the scenery and the clock's time. It
  subscribes to `PowerMeter.second`, so each sample's watts are the ones the screen showed:
  each second it builds a `RideSample` (the second, the lap, the segment and its kind, the
  cadence and resistance the bike reported, the target the bike was sent, the watts), writes it
  with `append` in its own transaction, and folds it into running totals: sum and maximum of
  power and cadence, output and work energy. When the ride ends it closes the record with the
  `RideSummary`: duration, laps finished, average and maximum power and cadence, output and
  work energy in kJ, whether it ended early, and the intensity log. Writes go through one
  queue, so the record is opened before its first sample; a write that fails sets `failed` and
  the ride goes on. `settled()` resolves when every write so far is made.
- **Bounded memory** — the recorder holds the totals, which are six numbers, and a `RingBuffer`
  of the last 60 samples (`window`) for the screen, and nothing more, so a ride of any length
  costs the same (L2-013 AC3). A unit test rides 60 minutes and finds 60 samples in memory and
  3600 in the store.
- **`provideRideRecorder()`** — provided by the `RideFlow` component after the engine, which
  injects it once so that it records from the ride's first second. The engine gains `route`, the
  route being ridden, which the record's route comes from.
- **Open rides** — `open()` writes the ride with `status: 'open'`. `close()` writes the summary
  and `status: 'closed'`. `recoverOpen(isLive)` closes every open ride from its stored samples
  with `summariseSamples`, as `endedEarly: true`, so a reload or a close keeps the ride as ended
  early. The intensity log was in memory and is not recovered; the targets it led to are in the
  samples.
- **`RideLock`** (`domain/rides/`) — a ride being ridden is open too, and must not be taken for
  one cut short when Quest opens in a second tab. The recorder holds a Web Lock named for the
  ride from its start until its record is closed; the browser releases it when the page reloads
  or closes, which is exactly when the ride is cut short. `recoverOpen` skips a ride whose lock
  is held.
- **Recovery at start-up** — `recoverRides()` (app, `ride/`) runs once from an environment
  initializer on the lazy parent route of the rider's pages, so its code stays out of the
  initial bundle. If a recovered ride belongs to the current rider it sets
  `RecoveredRideNotice`, and `RiderShell`, the lazy component the rider's pages now stand in,
  shows a warning `qs-ride-note`: "Your last ride was cut short. It was kept as ended early."
  The rider dismisses it. A device that cannot be read recovers nothing; the rides stay open
  for the next start.
- **No network** — the recorder and the store use IndexedDB only. The app's content security
  policy (app-shell) allows no origin for `connect-src` but its own and YouTube's metadata, so no
  ride data can be sent.
- **`RideRecord`** carries `outputKj` and `workKj` as numbers rounded to 0.1 kJ for display; the
  unrounded sums are stored.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **End ride early** (dialog): [`default`](../../../mocks/dialogs/end-ride/default.html), [`busy`](../../../mocks/dialogs/end-ride/busy.html), [`failed`](../../../mocks/dialogs/end-ride/failed.html). `busy` while the record closes.
- **Ride notice** (notification): [`info`](../../../mocks/notifications/ride-notice/info.html), [`success`](../../../mocks/notifications/ride-notice/success.html), [`warning`](../../../mocks/notifications/ride-notice/warning.html), [`danger`](../../../mocks/notifications/ride-notice/danger.html). `warning` when a ride was recovered as ended early.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-013` | `L1-005` | **Record a ride.**<br>Each second of a ride, Quest records the elapsed time, the lap, the segment, the cadence, the resistance the bike reports, the target resistance and the estimated power.<br>1. Given a ride in progress, when each second passes on the clock, then one sample is added with those fields.<br>2. Given a ride ends, when its record is saved, then it holds the route, the scenery, the start time, the duration, the laps finished, the average and maximum power and cadence, the output in kJ, the work energy of L2-015, and whether it ended early.<br>3. Given a 60-minute ride, when it runs to its end, then the memory held for its samples does not grow beyond a fixed bound: samples are kept in a fixed-size window or written to storage as they are made. |
| `L2-014` | `L1-005` | **Keep rides on the device.**<br>1. Given the device has no network, when a ride ends, then its record is saved on the device and is listed after Quest is closed and opened again.<br>2. Given a ride in progress, when the page is reloaded or closed, then the samples up to that moment are kept and the ride appears as ended early.<br>3. Given saved rides, when the rider opens their ride history, then it lists only the current rider's rides, each with its date, its route, its duration and its output, newest first. |
| `L2-029` | `L1-005` | **No data leaves the device.**<br>1. Given any ride, when it is recorded and saved, then no ride data is sent over the network.<br>2. Given the app, when it requests anything, then the only origins outside its own are YouTube's, and only for the player of L2-023; a content security policy allows no other. |

## Diagrams

### System context

Quest keeps every ride on the device; no ride data crosses the network.

![C4 system context: record a ride on the device](diagrams/c4-context.png)

### Containers

`@quest/domain` writes to IndexedDB in the browser; there is no server.

![C4 container view: record a ride on the device](diagrams/c4-container.png)

### Components

The recorder writes one sample a second through the `RIDE_STORE` token; the store owns the schema.

![C4 component view: record a ride on the device](diagrams/c4-component.png)

### Class structure

A record references its samples by ride ID; the recorder keeps only a 60-sample ring buffer in memory.

![Class diagram: record a ride on the device](diagrams/class-structure.png)

### Behaviour — record each second and close the ride

One sample is written each second and folded into the totals, so memory stays bounded (L2-013). A closed tab leaves an open ride that the next start-up closes as ended early (L2-014 AC2).

![Sequence diagram: record each second and close the ride](diagrams/sequence-record.png)
