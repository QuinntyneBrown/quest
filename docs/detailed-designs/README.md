# Detailed designs

One design per feature, grouped by subsystem (`{subsystem}/{feature}/README.md`), written with
the `writing-software-design-documents` skill from the L2 requirements in
[`docs/specs/L2.md`](../specs/L2.md) and the mocks in [`docs/mocks/`](../mocks/index.html).
Each design names the requirements it satisfies and the mocks it follows, and carries C4,
class and sequence diagrams. Each `diagrams/` folder holds the PlantUML sources and the PNG
files rendered from them.

## Shape of the system

Quest is static files in Chrome or Edge. It has no backend, so the sequence diagrams separate
the tiers on the device instead of a frontend and a backend: the `quest` application, the
`@quest/domain` library, the lazy libraries (`@quest/world`, `@quest/video`) and the device
itself (IndexedDB, the browser's Bluetooth stack and the bike). The dependency direction is the
one in `AGENTS.md`: `quest` depends on `components`, `api` and `domain`; `domain` depends on
`api`; `components`, `world` and `video` take types from `api`; `api` depends on nothing.
`@quest/world` and `@quest/video` are the two libraries this design adds to the baseline; the
change that scaffolds each one adds it to that rule and to the ESLint boundaries.

Decisions taken in these designs that need an ADR before code are listed under
[Decisions awaiting an ADR](#decisions-awaiting-an-adr).

### Bike link (`bike-link/`)

The Bluetooth link to the Echelon bike: connecting, keeping it alive, reconnecting and sending the target resistance.

| Feature | L2 requirements |
|---|---|
| [Connect the bike](bike-link/connect-bike/README.md) | L2-001 |
| [Keep the link alive](bike-link/keep-link-alive/README.md) | L2-002 |
| [Reconnect on its own](bike-link/reconnect/README.md) | L2-003 |
| [Send the target resistance](bike-link/send-target-resistance/README.md) | L2-009, L2-010 |

### Routes (`routes/`)

The hand-built routes: their files, validation, laps and the route list the rider chooses from.

| Feature | L2 requirements |
|---|---|
| [Route definition and laps](routes/route-definition/README.md) | L2-004, L2-005 |
| [Choose a route](routes/choose-route/README.md) | L2-006 |

### World (`world/`)

The places the rider rides through: choosing a scenery, the 3D scene and the map of the loop, in the lazy `@quest/world` library.

| Feature | L2 requirements |
|---|---|
| [Choose a scenery](world/choose-scenery/README.md) | L2-007 |
| [The 3D ride](world/ride-scene/README.md) | L2-008, L2-019, L2-020, L2-021 |
| [Map of the ride](world/ride-map/README.md) | L2-033, L2-034 |

### Ride (`ride/`)

The ride itself: its life cycle, the cockpit and its segment cue, and the intensity control.

| Feature | L2 requirements |
|---|---|
| [Start, pause and end a ride](ride/run-a-ride/README.md) | L2-011 |
| [Ride screen and segment cue](ride/ride-screen/README.md) | L2-009, L2-005, L2-032 |
| [Intensity control](ride/intensity-control/README.md) | L2-024, L2-025 |

### Records (`records/`)

What a ride leaves behind on the device: the power model, the record, the history and the summary.

| Feature | L2 requirements |
|---|---|
| [Power model](records/power-model/README.md) | L2-012 |
| [Record a ride on the device](records/record-a-ride/README.md) | L2-013, L2-014, L2-029 |
| [Ride history and progress](records/ride-history/README.md) | L2-014, L2-017 |
| [Ride summary](records/ride-summary/README.md) | L2-013, L2-015, L2-025, L2-031 |

### Bests (`bests/`)

The rider racing their own best and the household: work energy, personal bests, the live race and the leaderboard.

| Feature | L2 requirements |
|---|---|
| [Personal best](bests/personal-best/README.md) | L2-015 |
| [Ahead or behind, live](bests/ahead-or-behind/README.md) | L2-016 |
| [Leaderboard](bests/leaderboard/README.md) | L2-031 |

### Riders (`riders/`)

The people who ride on one device: who is riding and how their rider looks.

| Feature | L2 requirements |
|---|---|
| [Who's riding](riders/whos-riding/README.md) | L2-030 |
| [Choose the rider's look](riders/choose-look/README.md) | L2-018 |

### Video (`video/`)

The rider's YouTube playlist and the picture-in-picture player, in the lazy `@quest/video` library.

| Feature | L2 requirements |
|---|---|
| [YouTube playlist](video/playlist/README.md) | L2-022 |
| [Picture-in-picture player](video/pip-player/README.md) | L2-023, L2-029 |

### Platform (`platform/`)

What every screen stands on: lazy routes, budgets, form factors, accessibility, motion and the content security policy.

| Feature | L2 requirements |
|---|---|
| [App shell, form factors and accessibility](platform/app-shell/README.md) | L2-020, L2-026, L2-027, L2-028, L2-029 |

## Coverage

Every L2 requirement is designed by at least one feature. A requirement whose criteria span two
slices is listed in both, and each design says which criteria it carries.

| L2 requirement | Refines (L1) | Designed in |
|---|---|---|
| `L2-001` Connect to the bike | `L1-001` Pair with the bike | [Connect the bike](bike-link/connect-bike/README.md) |
| `L2-002` Keep the link alive | `L1-001` Pair with the bike | [Keep the link alive](bike-link/keep-link-alive/README.md) |
| `L2-003` Reconnect on its own | `L1-001` Pair with the bike | [Reconnect on its own](bike-link/reconnect/README.md) |
| `L2-004` Route definition | `L1-002` Hand-built routes | [Route definition and laps](routes/route-definition/README.md) |
| `L2-005` Laps | `L1-002` Hand-built routes | [Route definition and laps](routes/route-definition/README.md), [Ride screen and segment cue](ride/ride-screen/README.md) |
| `L2-006` Choose a route | `L1-002` Hand-built routes | [Choose a route](routes/choose-route/README.md) |
| `L2-007` Choose a scenery | `L1-003` Choose the scenery | [Choose a scenery](world/choose-scenery/README.md) |
| `L2-008` Scenery loops with the ride | `L1-003` Choose the scenery | [The 3D ride](world/ride-scene/README.md) |
| `L2-009` Send the target resistance | `L1-004` Set the resistance | [Send the target resistance](bike-link/send-target-resistance/README.md), [Ride screen and segment cue](ride/ride-screen/README.md) |
| `L2-010` Resistance only follows the route | `L1-004` Set the resistance | [Send the target resistance](bike-link/send-target-resistance/README.md) |
| `L2-011` Start, pause and end a ride | `L1-005` Record each ride | [Start, pause and end a ride](ride/run-a-ride/README.md) |
| `L2-012` Power | `L1-005` Record each ride | [Power model](records/power-model/README.md) |
| `L2-013` Record a ride | `L1-005` Record each ride | [Record a ride on the device](records/record-a-ride/README.md), [Ride summary](records/ride-summary/README.md) |
| `L2-014` Keep rides on the device | `L1-005` Record each ride | [Record a ride on the device](records/record-a-ride/README.md), [Ride history and progress](records/ride-history/README.md) |
| `L2-015` Personal best | `L1-006` Personal best | [Ride summary](records/ride-summary/README.md), [Personal best](bests/personal-best/README.md) |
| `L2-016` Ahead or behind, live | `L1-006` Personal best | [Ahead or behind, live](bests/ahead-or-behind/README.md) |
| `L2-017` Progress over time | `L1-006` Personal best | [Ride history and progress](records/ride-history/README.md) |
| `L2-018` Choose the rider | `L1-007` Choose the rider | [Choose the rider's look](riders/choose-look/README.md) |
| `L2-019` The 3D ride | `L1-008` Beautiful 3D | [The 3D ride](world/ride-scene/README.md) |
| `L2-020` Respect reduced motion | `L1-008` Beautiful 3D | [The 3D ride](world/ride-scene/README.md), [App shell, form factors and accessibility](platform/app-shell/README.md) |
| `L2-021` 60 frames per second on a low-power tablet | `L1-009` 60 frames per second on a low-power tablet | [The 3D ride](world/ride-scene/README.md) |
| `L2-022` YouTube playlist | `L1-010` YouTube during the ride | [YouTube playlist](video/playlist/README.md) |
| `L2-023` Picture-in-picture player during the ride | `L1-010` YouTube during the ride | [Picture-in-picture player](video/pip-player/README.md) |
| `L2-024` Intensity control | `L1-011` Intensity control | [Intensity control](ride/intensity-control/README.md) |
| `L2-025` Intensity and the personal best | `L1-011` Intensity control | [Intensity control](ride/intensity-control/README.md), [Ride summary](records/ride-summary/README.md) |
| `L2-026` Form factors | `L1-008` Beautiful 3D | [App shell, form factors and accessibility](platform/app-shell/README.md) |
| `L2-027` Accessible | `L1-008` Beautiful 3D | [App shell, form factors and accessibility](platform/app-shell/README.md) |
| `L2-028` Fast to open | `L1-009` 60 frames per second on a low-power tablet | [App shell, form factors and accessibility](platform/app-shell/README.md) |
| `L2-029` No data leaves the device | `L1-005` Record each ride | [Record a ride on the device](records/record-a-ride/README.md), [Picture-in-picture player](video/pip-player/README.md), [App shell, form factors and accessibility](platform/app-shell/README.md) |
| `L2-030` Who's riding | `L1-012` Who's riding | [Who's riding](riders/whos-riding/README.md) |
| `L2-031` Leaderboard | `L1-012` Who's riding | [Ride summary](records/ride-summary/README.md), [Leaderboard](bests/leaderboard/README.md) |
| `L2-032` Segment change cue | `L1-004` Set the resistance | [Ride screen and segment cue](ride/ride-screen/README.md) |
| `L2-033` Picture-in-picture map | `L1-013` Map of the ride | [Map of the ride](world/ride-map/README.md) |
| `L2-034` Full map | `L1-013` Map of the ride | [Map of the ride](world/ride-map/README.md) |

## Decisions awaiting an ADR

1. IndexedDB holds every rider's record on the device (`storage/`), one sample written per
   second (record-a-ride).
2. The power model `P = (22 + 13.45 × r) × (c / 86)^1.6` watts, from the ride study's
   `docs/mocks/ride/src/ride.js` (power-model).
3. Three.js with the WebGPU renderer and TSL draws the scenery, in a lazy `@quest/world`
   library (ride-scene).
4. The YouTube player is a `youtube-nocookie.com` iframe driven by `postMessage`, in a lazy
   `@quest/video` library, with no YouTube script on the page (pip-player).
5. A content security policy allows YouTube's origins only (app-shell).

## Regenerating the diagrams

```sh
python .claude/skills/writing-software-design-documents/scripts/render_puml.py docs/detailed-designs
```

The script needs Java, `plantuml.jar` (`PLANTUML_JAR`) and Graphviz.
