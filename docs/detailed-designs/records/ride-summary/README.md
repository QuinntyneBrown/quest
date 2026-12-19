# Ride summary

## Overview

When a ride ends, Quest shows its summary: the work energy large, whether it is a new personal
best, the rider's new place on the leaderboard when they moved up, the ride's stats and a chart of
power across the route. The same page opens any past ride from the history.

**outcome** — headline of a summary: new best, moved up, first ride on the route, off the best by
a stated number of kJ, or ended early

This feature presents what other slices decide. It shows the record's fields (L2-013 AC2), says
when the ride is a new best (L2-015 AC3), and states the new leaderboard place (L2-031 AC4). A ride
at a higher intensity is judged as it is, so its summary can show a new best (L2-025 AC1).

## Description

- **Opening it** — once a ride is over and its record is saved, the ride screen's sheet says
  "Opening your summary…" and after about 2 seconds the app goes to `/rides/:id` with the
  navigation state `justRidden`. A ride that could not be saved has no summary: the sheet stays,
  with the way back to the routes.
- **`SummaryPage`** (`quest`, route `/rides/:id`) — loads `RIDE_STORE.get(id)`, its samples, the
  route and the rider's closed rides on the route, and derives the outcome with `summarize()`.
  With `justRidden` it shows the outcome, the celebration, Done and Ride again. Without it,
  opened from the history or by its address, it is the mock's `read-only` state: a back link,
  "Back to ride history", no Ride again and no celebration, and the ride is told against the
  best as it stands today ("Personal best" when it is the best). A ride that is not on the
  device, is still open, or is another rider's is not found. `loading` and `error` are the
  mocks'.
- **`summarize(ride, rides)`** (`domain/rides/`) — pure: `ended-early` for an early ride,
  `first-ride` when no ride before it was ridden to the end, `new-best` with the margin when it
  beats the best of the rides before it, otherwise `off-best` with the gap in kJ (0 when it
  matches). It also says whether the ride is the best today, and which ride is. `moved-up` and
  the place join with the leaderboard.
- **`SummaryHero`** (`@quest/components`, mock block `.summary-hero`, `--best`) — the kicker, the
  headline, the outcome sentence and the work energy in kJ; an "Ended early · not counted for
  your best" tag. A new best plays the confetti once, 24 fixed pieces, which
  `prefers-reduced-motion: reduce` removes. The scenery photograph joins with the sceneries.
- **`StatGrid`** (`.stat-grid`, `.stat-tile`) — output, duration (with "of 30:00" for an early
  end), laps, average and max power, and average and max cadence.
- **`PowerChart`** (`.power-chart`) and **`powerChart(samples, length)`** (`domain/rides/`) —
  power across the ride over bands coloured by segment kind and named by the legend, with its
  axis outside the SVG and a text alternative giving the average power in each kind of segment.
  The line averages the samples into at most 240 points. The chart is as long as the route, so
  a ride ended early stops part of the way along.
- **The line under the chart** — the route, the intensity (`formatIntensity`: "Intensity 5 → 8
  at 0:10"; presses within one second read as the level they ended on) and when it was ridden.
- **Actions** — Done and Ride again after a ride; Back to ride history for a past ride. See
  leaderboard joins with the leaderboard.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **Ride summary** (page, `/rides/:id`): [`default`](../../../mocks/pages/summary/default.html), [`new-best`](../../../mocks/pages/summary/new-best.html), [`moved-up`](../../../mocks/pages/summary/moved-up.html), [`first-ride`](../../../mocks/pages/summary/first-ride.html), [`ended-early`](../../../mocks/pages/summary/ended-early.html), [`loading`](../../../mocks/pages/summary/loading.html), [`error`](../../../mocks/pages/summary/error.html), [`read-only`](../../../mocks/pages/summary/read-only.html). `new-best`, `moved-up`, `first-ride` and `ended-early` are the outcomes; `read-only` is a past ride opened from the history.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-013` | `L1-005` | **Record a ride.**<br>Each second of a ride, Quest records the elapsed time, the lap, the segment, the cadence, the resistance the bike reports, the target resistance and the estimated power.<br>1. Given a ride in progress, when each second passes on the clock, then one sample is added with those fields.<br>2. Given a ride ends, when its record is saved, then it holds the route, the scenery, the start time, the duration, the laps finished, the average and maximum power and cadence, the output in kJ, the work energy of L2-019, and whether it ended early.<br>3. Given a 60-minute ride, when it runs to its end, then the memory held for its samples does not grow beyond a fixed bound: samples are kept in a fixed-size window or written to storage as they are made. |
| `L2-015` | `L1-006` | **Personal best.**<br>A ride's work energy is the sum, over every second of its work segments, of the estimated power, in kJ. Warm-up, recovery and cool-down seconds add nothing. The personal best on a route is the ride on that route with the most work energy, among that rider's own rides (L2-030).<br>1. Given a ride whose work segments last 600 seconds at 300 W and whose other segments last 900 seconds at 150 W, when its work energy is computed, then it is 180 kJ.<br>2. Given two finished rides by the same rider on the same route with 170 kJ and 180 kJ of work energy, when that rider's best on the route is looked up, then it is the 180 kJ ride.<br>6. Given Quinn's best on a route is 180 kJ and another rider's is 200 kJ, when Quinn rides it, then Quinn is compared with his own 180 kJ.<br>3. Given a finished ride beats the route's best, when it is saved, then it becomes the best and the summary says it is a new personal best.<br>4. Given a ride ended early, when bests are compared, then it can never become the best.<br>5. Given a route never ridden to the end, when the rider looks at it, then it shows no best. |
| `L2-025` | `L1-011` | **Intensity and the personal best.**<br>1. Given a ride at any intensity, when its work energy is compared with the route's best, then it is compared as it is, so a higher intensity can lead to a new best.<br>2. Given a finished ride, when its record is saved, then it holds every change of intensity with the time it was made. |
| `L2-031` | `L1-012` | **Leaderboard.**<br>1. Given riders with personal bests on a route, when anyone opens that route's leaderboard, then it lists each rider once, ranked by their best work energy, highest first, with the kJ and the date of the ride.<br>2. Given a rider who has never finished the route, when the leaderboard is shown, then they are not on it.<br>3. Given two riders with the same best, when the leaderboard is shown, then the one who set it first is ranked first.<br>4. Given a rider sets a new best that moves them up, when the ride's summary is shown, then it says their new place on the leaderboard. |

## Diagrams

### System context

The rider reads the summary on the device; it comes from the record kept there.

![C4 system context: ride summary](diagrams/c4-context.png)

### Containers

The page reads the record and its samples from IndexedDB through `@quest/domain`.

![C4 container view: ride summary](diagrams/c4-container.png)

### Components

The page gathers the previous best and places, and a pure helper decides the outcome the hero shows.

![C4 component view: ride summary](diagrams/c4-component.png)

### Class structure

`Outcome` is the one type the hero needs; the chart takes the samples and the timeline.

![Class diagram: ride summary](diagrams/class-structure.png)

### Behaviour — show the summary of a finished ride

After a ride the page compares it with the previous best and leaderboard place, then shows the outcome and the recorded stats (L2-013 AC2, L2-015 AC3, L2-031 AC4, L2-025 AC1).

![Sequence diagram: show the summary of a finished ride](diagrams/sequence-summary.png)
