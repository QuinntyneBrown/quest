# The 3D ride

## Overview

Quest shows the ride in 3D: the chosen rider (choose-look) pedalling through the chosen scenery at
the bike's cadence. The picture is the reason Quest exists beside Telo Ride and Telo Ride 1, and
it runs for an hour or more on a tablet beside the bike, so it is scaled to the device and stays
as smooth at the end of a ride as at the start.

**scene path** — closed curve through the scenery that the rider follows; it loops, so a ride of
any length fits it

**distance** — metres travelled along the scene path, wrapped at the path's length

**quality tier** — set of rendering settings (pixel ratio, shadow map size, draw distance) that the
renderer steps down and up to hold the frame time

**simulated low-power tablet** — Chrome at 1194 × 834 with the CPU throttled 4 times

This feature owns the `@quest/world` library. The library is imported dynamically by the ride
page only, so neither Three.js nor any scenery asset is in the initial bundle.

## Description

- **`RideScene`** (`@quest/world`, selector `qs-ride-scene`) — the canvas behind the cockpit. It
  takes `use`, the backend found for the device, and `distance`, a function it calls each frame
  for how far the rider has moved; it creates the renderer, the scene and the loop, and emits
  `failed` if the device cannot start it. `RidePage` fetches it with a dynamic import once the
  ride screen has drawn (ADR 0005) and puts it behind the cockpit, where it fades in over the
  scenery's picture on its first frame. `scenery`, `look` and `paused` inputs join with the
  slices that use them.
- **`drawBackend()`** (`@quest/world/support`) — `webgpu` if the browser gives an adapter,
  `webgl2` if it has that, otherwise `null`. It holds no 3D code and is asked before the
  library is fetched: a device that cannot draw the scene never pays for it and rides over the
  picture.
- **`SceneRenderer`** (`@quest/world`) — `WebGPURenderer` from `three/webgpu` with TSL node
  materials, on its WebGL 2 backend where WebGPU is missing. Pixel ratio is capped at 1.5 and
  the low-power GPU is asked for. One animation loop drives it.
- **Test scenery** (`@quest/world`, `buildTestScenery`) — flat ground in two greens, a road
  round a 700 m loop with a dashed centre line, and instanced trees, lit by a sky light and a
  sun without shadows. It stands in until the first real scenery.
- **`loadScenery`** (`@quest/world`) — loads a built scenery from its `assets` folder on Quest's
  own origin: `path.json` (its looping path, its sky colour and haze) and `<id>.glb`, read with
  Three.js's `GLTFLoader`. The geometry carries its colours and its baked light in its vertices,
  so it is drawn unlit with three node materials: one for the land and what stands on it, one
  seen from both sides for the leaves, and one for the water, whose colour ripples in TSL. A
  file that cannot be read, or is not a path and a sky, rejects, and the ride goes on over the
  scenery's picture. A scenery with no `assets` yet is ridden through the test scenery.
- **The asset pipeline** (`tools/blender/build_scenery.py`, `tools/blender/sceneries/`) — builds
  a scenery in Blender from a script and a scenery file, and writes the `.glb`, `path.json` and
  `map.json` into `public/scenery/<id>/`. See `tools/blender/README.md`. Lakeside Park is the
  first: a path round a park beside a lake, with willows, rocks, benches, lamps, a skyline
  across the water and sails on it; 36,513 triangles in four draw calls, 694 kB. It has no
  textures, so KTX2 is not used yet. Alpine Pass and Coastal Cliffs are built by the same script
  from their own themes, with paths that climb and fall, and so are Desert Canyon, Forest Trail
  and River City at Night. `path.json` may say how bright the light on the rider is (`light`,
  for dusk and night) and what colour the water's ripples catch (`ripple`). The test scenery
  stays for a scenery listed without its files.
- **`ScenePath`** (`@quest/world`) — closed Catmull-Rom curve through the scenery's control
  points, sampled into short pieces with their lengths. `pose(distance)` returns the position
  and heading at `distance mod length`, so the rider never reaches an end (L2-008 AC1).
- **`speedFromCadence(cadence)`** (`domain/engine/`) — pure: 0 m/s at 0 rpm, rising with cadence,
  at 6 m for each turn of the cranks (ADR 0005).
- **`RiderMotion`** (`domain/engine/`, provided with the ride engine) — each second of the ride
  it adds the distance covered at the reported cadence, so a paused ride does not move and 0
  rpm stands still (L2-008 AC2). `metres` is the distance at the last second; `now()` carries
  it on between seconds for a frame. It is driven by the ride's clock, not by frames, so the
  ride and its tests never depend on the scene being drawn.
- **`RiderFigure`** (`@quest/world`) — the chosen look as a rider on a bike, placed on the path
  at the rider's distance and seen from behind. It is a few dozen simple shapes sharing four
  geometries, with no skeleton and no file to load: the look's height scales it, its build
  thickens the limbs and body, the helmet and the frame take one colour and the kit the other.
  Each frame the cranks are turned to the angle the ride gives and each leg is bent by
  `kneeAt`, a two-bar solver, to keep its foot on its pedal (L2-019 AC1). Its geometries and
  materials go into the scene's `Disposables`.
- **`crankTurns(metres)`** (`domain/engine/`) — the turns of the cranks for a distance moved,
  which is the cadence added up over the ride: the pedals turn at the reported cadence, stand
  still at 0 rpm and do not turn while the ride is paused. The ride screen carries the turns
  on the scene (`data-crank-turns`) and the scene carries the look drawn (`data-rider`), which
  is what the tests read.
- **`QualityGovernor`** (`@quest/world`) — pure. It is told each frame's time and judges them two
  seconds at a time: a median over 16.7 ms steps down one tier; a median within three quarters
  of that for 10 seconds steps up one. After a step it watches afresh. A frame of no length, or
  of more than a second (a hidden tab), is not counted. There are four tiers
  (`QUALITY_TIERS`): pixel ratio 1.5, 1.2, 1 and 0.75, and from the third tier the scenery is
  drawn to 80% and then 60% of its distance, with the haze brought in to match. There are no
  shadows to give up: the sceneries' light is baked (L2-021 AC2). The scene carries its tier
  as `data-quality`.
- **Reduced motion** — `cameraSway(crankAngle, reduced)` leans the camera a little from side to
  side once a turn of the cranks and lifts it twice a turn, so it moves only while the rider
  pedals. `RideScene` follows `prefers-reduced-motion` while it lives: when it is `reduce` the
  sway is nothing, even if asked for mid-ride, and the scene carries `data-sway="off"`. View
  transitions between screens are already instant under reduced motion (the reset stylesheet)
  (L2-020).
- **The frame-time check** (`e2e/perf/frame-times.spec.ts`) — a ride on the simulated low-power
  tablet, 1194 × 834 with the CPU throttled 4 times, measuring every frame from one repaint to
  the next and asserting L2-021 AC1. It is left out of every run unless `QUEST_PERF=1` is set,
  and must be run headed to measure a GPU.
- **Disposal** — `RideScene`'s `DestroyRef` stops the animation loop, disconnects its resize
  observer and calls `dispose()` on every geometry, material, instanced mesh and the renderer,
  through one `Disposables` list that every creation registers with (L2-019 AC3).
- **Without the scene** — the ride goes on over the scenery's picture. A device that cannot
  draw 3D is told nothing; one that fails to start the scene gets a notice. This departs from
  the mock's `error` state, which stops the ride (ADR 0005).

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

- **The ride** (page, `/ride`): [`default`](../../../mocks/pages/ride/default.html), [`loading`](../../../mocks/pages/ride/loading.html), [`empty`](../../../mocks/pages/ride/empty.html), [`error`](../../../mocks/pages/ride/error.html), [`warm-up`](../../../mocks/pages/ride/warm-up.html), [`cue-work`](../../../mocks/pages/ride/cue-work.html), [`cue-recover`](../../../mocks/pages/ride/cue-recover.html), [`cue-warm-up`](../../../mocks/pages/ride/cue-warm-up.html), [`cue-cool-down`](../../../mocks/pages/ride/cue-cool-down.html), [`behind`](../../../mocks/pages/ride/behind.html), [`recovery`](../../../mocks/pages/ride/recovery.html), [`cool-down`](../../../mocks/pages/ride/cool-down.html), [`countdown`](../../../mocks/pages/ride/countdown.html), [`intensity-change`](../../../mocks/pages/ride/intensity-change.html), [`intensity-recovery`](../../../mocks/pages/ride/intensity-recovery.html), [`intensity-max`](../../../mocks/pages/ride/intensity-max.html), [`no-best`](../../../mocks/pages/ride/no-best.html), [`player-moved`](../../../mocks/pages/ride/player-moved.html), [`player-large`](../../../mocks/pages/ride/player-large.html), [`player-hidden`](../../../mocks/pages/ride/player-hidden.html), [`playlist-end`](../../../mocks/pages/ride/playlist-end.html), [`offline`](../../../mocks/pages/ride/offline.html), [`final`](../../../mocks/pages/ride/final.html), [`finishing`](../../../mocks/pages/ride/finishing.html). The scene fills the screen behind the cockpit; `loading` and `error` cover the lazy load.
- **Choose a scenery** (page, `/ride/scenery`): [`default`](../../../mocks/pages/scenery/default.html), [`loading`](../../../mocks/pages/scenery/loading.html), [`error`](../../../mocks/pages/scenery/error.html).

The ride study in [`docs/mocks/ride/`](../../../mocks/ride/README.md) is the reference for the renderer: a looping path, a rider figure, cached terrain and a camera without cuts or shake.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-008` | `L1-003` | **Scenery loops with the ride.**<br>A scenery is a place to ride through, not a course: its path loops, so a ride of any length fits it.<br>1. Given a 60-minute route in any scenery, when the ride runs to its end, then the rider moves through the scenery for the whole ride without stopping at an end of the path.<br>2. Given a ride, when the rider pedals faster, then the rider moves through the scenery faster, and when they stop pedalling, the rider stops moving. |
| `L2-019` | `L1-008` | **The 3D ride.**<br>1. Given a ride in progress, when the rider looks at the ride screen, then the chosen rider is shown riding through the chosen scenery in 3D, with the pedals turning at the bike's cadence.<br>2. Given the 3D library and the scenery assets, when the app first loads, then they are not in the initial bundle and are loaded only when a ride screen opens.<br>3. Given the rider leaves the ride screen, when it is destroyed, then every geometry, material, texture, render target and renderer it created is disposed, and repeated entering and leaving keeps the heap stable. |
| `L2-020` | `L1-008` | **Respect reduced motion.**<br>1. Given `prefers-reduced-motion: reduce`, when the rider moves between screens, then the transitions are instant or a fade, and the ride camera does not sway or shake. |
| `L2-021` | `L1-009` | **60 frames per second on a low-power tablet.**<br>A simulated low-power tablet is Chrome at 1194 × 834 with its CPU throttled 4 times. Like the heap checks, this test runs only when a person asks.<br>1. Given a simulated low-power tablet and any scenery, when a ride runs for 5 minutes, then the median frame time is at most 16.7 ms and at least 99% of frames take at most 33 ms.<br>2. Given a slower device, when the frame rate drops below 60, then Quest lowers rendering detail (resolution, shadows, distance) before it drops a frame, and restores it when there is room. |

## Diagrams

### System context

The rider watches their figure ride through the scenery; the scene is drawn on the device.

![C4 system context: the 3d ride](diagrams/c4-context.png)

### Containers

`@quest/world` is a lazy library: the ride page imports it dynamically and it loads the scenery assets from the same origin.

![C4 container view: the 3d ride](diagrams/c4-container.png)

### Components

`RideScene` owns the renderer, the path, the figure, the governor and the disposables, so leaving the ride releases all of them together.

![C4 component view: the 3d ride](diagrams/c4-component.png)

### Class structure

Every GPU resource passes through `Disposables`; the governor chooses among four quality tiers.

![Class diagram: the 3d ride](diagrams/class-structure.png)

### Behaviour — load the scene and draw a frame

The ride page defers the scene; each frame advances the rider along the looping path at a speed from cadence and lets the governor hold 60 frames per second (L2-008, L2-019 AC1, L2-021).

![Sequence diagram: load the scene and draw a frame](diagrams/sequence-frame.png)

### Behaviour — leave the ride and release the scene

Leaving the ride screen cancels the loop and the load and disposes every GPU resource, which keeps the heap stable across repeated visits (L2-019 AC3).

![Sequence diagram: leave the ride and release the scene](diagrams/sequence-dispose.png)

## Road cyclist and lighting (ADR 0009, L2-019 AC4–5)

Use the existing ride mocks and the [Magic Patterns map review](https://www.magicpatterns.com/os/gJjMTvJ5Lv7VoxRN41wBc9?file=wiXmwBFdZpgZqBiqpP19Lx).
The chase camera frames the rider between the left readouts and right intensity
panel. The road bike is fitted to the Blender contact points. The lead crank
runs opposite the bake and drives the arms, shoulders, legs and shoes in phase.
A short path sample supplies grade and banking. Reduced motion removes the extra rock.
A failed body load keeps the articulated fallback, without interrupting the clock.

Use a world-space detail tile for the road, sky and water. Keep small detail near
the rider and lower contrast in the distance to prevent shimmer. Use the same sun
bearing for the highlight and sky. Use the local clock only for ambient motion.

```mermaid
flowchart LR
  Distance --> Pose --> Camera
  Pose --> Bike
  Crank --> Mixer --> Skin
  Crank --> Shoes
  LocalAssets --> Sky
  LocalAssets --> Road
  LocalAssets --> Water
```
### Frame timing

Measure consecutive animation frame timestamps. At the spec’s tenth of a millisecond precision, 16.7 ms is on time. Keep the 12.5 ms recovery threshold. Timing after rendering would include variable submission time.
