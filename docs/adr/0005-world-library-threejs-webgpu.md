# 0005. The 3D scene: a `world` library on Three.js, WebGPU and TSL

- **Status:** Accepted
- **Date:** 2026-12-18

## Context

Quest's mission is riding through beautiful scenery, and AGENTS.md asks for WebGPU with TSL for
anything drawn in 3D, for large libraries to be imported dynamically, and for everything a scene
creates to be released when the rider leaves. The 3D code is the heaviest thing Quest ships:
Three.js with its WebGPU renderer is about 830 kB raw (184 kB transferred). It must never reach a
rider who is choosing a route, and it must not slow the ride it decorates.

Three questions had to be settled before the first scene could be drawn.

1. **Where the 3D code lives.** The baseline libraries are `api`, `domain` and `components`.
   Putting Three.js in `components` would make a presentation library depend on a renderer and
   invite a static import from a page.
2. **How it is loaded.** AGENTS.md prefers `@defer` for heavy UI. Measured in this workspace,
   one `@defer` block on the ride page adds 6.8 kB of the framework's defer runtime to the
   _initial_ bundle (292.7 kB to 299.5 kB, against a 300 kB warning), as it did in the app shell
   in #47. A dynamic `import()` and `ViewContainerRef.createComponent` add nothing.
3. **What happens where the scene cannot be drawn**, and how specs run a ride of an hour on the
   page's clock when every animation frame on that clock would be drawn.

## Decision

- **A `world` library**, imported as `@quest/world`, holds the 3D scene and is the only place
  that imports `three`. It is one lazy unit with one entry point. `@quest/world/support` is a
  second, tiny entry point with no 3D code: the check that decides whether to fetch the library.
  `@quest/world/map` (added with the ride map, #63) is a third, also without 3D code: the map is
  drawn on a 2D canvas and is shown whether or not the scene can be.
  Direction: `quest` → `world`; `world` → `api`, `domain`. ESLint enforces it.
- **Three.js `WebGPURenderer`** (`three/webgpu`) with node materials written in **TSL**
  (`three/tsl`). It draws with WebGPU where the browser gives an adapter and with its WebGL 2
  backend where it does not. The backend is found before the library is fetched
  (`drawBackend()`), by asking for an adapter, since a browser can have the WebGPU API and
  nothing behind it.
- **Loaded by dynamic import from the ride page, not `@defer`**, for the 6.8 kB above. This is a
  departure from AGENTS.md's wording for one case, with its reason measured; `@defer` stays the
  rule wherever its runtime is already paid for or the budget has room.
- **The ride never depends on the scene.** How far the rider has moved is `RiderMotion`, in
  `domain/engine/`, driven by the ride's clock and the cadence; the scene only asks it where
  the rider is when it draws a frame. A device that cannot draw 3D rides over the scenery's
  picture and is not told anything went wrong. A device that should be able to and fails gets a
  notice, and the ride goes on.
- **One list of disposables.** Every geometry, material, instanced mesh and the renderer is
  added to `Disposables` as it is made; the scene's `DestroyRef` stops the animation loop,
  disconnects its observer and disposes the list.
- **Low power first.** Pixel ratio is capped at 1.5, the renderer asks for the low-power GPU,
  lighting is a sky light and a sun with no shadows, and repeated things are instanced.
- **Speed through the scenery** is `speedFromCadence`: 6 m for each turn of the cranks, the
  roll-out of a middling road gear, so 90 rpm reads as about 32 km/h. It moves the scenery and
  nothing else.
- **Specs run with 3D drawing off** (`--disable-3d-apis` in `playwright.config.ts`), so a
  60-minute ride passes in seconds on the page's clock. `scene.spec.ts` turns it back on, in
  real time, with the browser's software renderer.

## Consequences

- The initial bundle is unchanged by the 3D code (293.2 kB raw). The library is fetched once,
  when the first ride screen opens.
- The mocks' `ride/error` state, which stops the ride when the scene cannot start, is not what
  Quest does: the ride goes on without the scene. The mock and the requirement should be brought
  in line with this, or this decision revisited.
- Most specs never draw the scene. What is proved about it is proved by `scene.spec.ts`, by the
  unit tests of the path and the disposal list, and by a person looking at it; heap checks
  across repeated enter and leave run only when a person asks, as AGENTS.md says.
- `three` is pinned to an exact version. Its WebGPU renderer and TSL are still moving, so an
  upgrade is a change of its own with the scene looked at afterwards.
