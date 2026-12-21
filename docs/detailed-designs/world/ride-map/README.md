# Map of the ride

## Overview

During a ride a small map sits in a corner of the ride screen, as in the ride study. It shows the
scenery's loop, the part ridden this lap and an arrow for the rider pointing the way they ride.
Tapping it opens a larger map of the whole loop over the ride, which goes on underneath.

**picture-in-picture map** — moving inset that crops a cached street map around the rider and
turns with them

**map layer** — street map of the scenery drawn once into an offscreen canvas and reused by every
frame

**full map** — dialog showing the whole loop, the part ridden this lap, the rider, the lap and the
place name

The map shows the scenery, never the route: it follows the same distance as the 3D scene
(ride-scene), so it starts again with each loop of the scenery. Everything it draws ships with
the scenery, so it works without a network.

## Description

- **`MapData`** (`@quest/world/map`) — built by `mapData` from two files that ship with the
  scenery: `path.json`, whose points are the very loop the 3D scene rides (so the map and the
  scene agree on where the rider is), and `map.json`, the water's edge and the land's bounds.
  No map tile is fetched.
- **`MapLayerCache`** (`@quest/world/map`) — draws the still layer (the land, the water and a
  faint 40 m grid, so the map is seen to move) once into a canvas of its own, two pixels to the
  metre and never more than 1400 px on a side, and keeps it for the ride. `release()` gives its
  memory back when the ride screen is left.
- **`MiniMap`** (`@quest/world/map`, selector `qs-mini-map`, mock block `.mini-map`) — a
  `<button>` named "Open the map" holding an `aria-hidden` canvas. RideScene sends each frame's distance
  through the ride page to MiniMap. The first frame cancels the 20 Hz fallback timer.
  Without 3D or after a scene failure, the timer samples motion with a one-pixel threshold for painting.
  Update lap and percentage before the paint decision. Otherwise a stop can leave the
  percentage from a skipped frame on screen when the distance settles near the last painted point.
  When the scene distance changes, even by a fraction of a pixel, the inset crops and turns the cached
  layer round the rider's pose, strokes the loop and the part ridden this lap, and draws the
  marker: one `drawImage` and two paths. It paints at most once for each frame the display
  shows, and reads its size from a resize observer, not from the page. It carries `data-lap`
  and `data-ridden` for the tests.
- **`rideProgress(distance, loopLength)`** (`@quest/world/map`) — pure: the laps of the loop
  ridden, the distance round it this lap and that as a share. The ridden part resets when the
  distance wraps.
- **`FullMapDialog`** (`quest`, `dialogs/full-map/`, opened through CDK Dialog by `RidePage`
  when the small map is pressed) — the place's name, the lap of the route as the cockpit says
  it, a 44 × 44 px close button, the map and a legend. CDK Dialog traps focus, closes on Escape
  and returns focus to the small map; a press on the dimmed ride outside it closes it too. The
  ride is not paused: the engine, the clock and the targets go on behind it. It rises into
  place as it opens, and opens with no animation under reduced motion. On a phone it is a sheet
  from the bottom.
- **`FullMap`** (`@quest/world/map`, selector `qs-full-map`) — the whole loop north up, fitted
  to its box with room round it: the cached layer, the loop, the part ridden this lap and the
  marker turned to the rider's heading. It follows the rider as the small map does and paints
  only when they have moved a pixel. `map-paint.ts` holds what the two maps share: the palette
  read from the tokens, the loop's strokes, the marker and the open water beyond the layer.
- **Placement** — `RidePage` places the mini map in the cockpit's bottom row beside the resistance, never over
  the target resistance, the segment, ahead or behind, the intensity control or the player. On a
  phone in portrait it is a 4 rem tile just above the bottom row, a 64 × 64 px target.
- **Reduced motion** — with `prefers-reduced-motion: reduce` the map turns without easing and the
  dialog opens and closes without animation.

### Mocks

The mocks in `docs/mocks/` are the source of truth for this slice's screens and states. The
BEM blocks named above are the mocks' own classes, kept by the components.

The map is drawn in `docs/mocks/`:

- **The ride** (page): [`map`](../../../mocks/pages/ride/map.html) is the picture-in-picture map
  (`.mini-map`), a button named "Open the map" in the cockpit's bottom row beside the
  resistance, turned so the rider's heading is up, with the loop, the part ridden this lap and
  the rider's marker. [`map-phone`](../../../mocks/pages/ride/map-phone.html) holds it at its
  phone size: a 4 rem tile just above the bottom row.
- **Full map** (dialog): [`default`](../../../mocks/dialogs/full-map/default.html) is the whole
  loop north up (`.full-map`), with the place's name, the lap, a legend and a 44 × 44 px close
  button; a sheet from the bottom on a phone.

Both draw with the `.ride-map__*` classes (land, water, street, loop, ridden, marker). The ride
study's map (`docs/mocks/ride/src/map.js`, the `#map` button of `ride.template.html`) is the
reference for how the street layer is cached and cropped.

## Requirements

The feature realizes the following level-2 (L2) requirements. Each L2 requirement refines the
level-1 (L1) requirement cited by identifier. The text is copied from `docs/specs/L2.md`.

| L2 ID | Refines (L1) | Requirement |
|-------|--------------|-------------|
| `L2-033` | `L1-013` | **Picture-in-picture map.**<br>During a ride a small map sits over a corner of the ride screen. It is a moving inset: the scenery's loop is drawn as a bright line over a simple street map, the part ridden this lap is drawn in a second colour, and a marker shows where the rider is and which way they face. It follows the same position as the 3D scene (L2-008), so it starts again with each loop.<br>1. Given a ride in progress, when the rider looks at the ride screen, then a small map is shown over a corner with the scenery's loop, the part ridden this lap and a marker for the rider that points the way they are riding, and it never hides the target resistance, the segment, ahead or behind, the intensity control or the YouTube player.<br>2. Given the rider moves along the scenery, when the scene advances, then the marker and the ridden part move with it, within one frame of the 3D scene, and the ridden part starts again when the scenery loops.<br>3. Given no network, when a ride starts, then the map is shown as normal: it is drawn from assets that ship with the scenery and never fetches map tiles.<br>4. Given the map, when it is drawn, then its street map is drawn once into a cached layer and each frame only crops and rotates that layer, so it costs no more than 1 ms a frame on the simulated low-power tablet (L2-021), and the cached layer is released when the ride screen is left.<br>5. Given the map is shown as an image, when a screen reader reaches it, then it is a button named "Open the map" and the drawing itself is hidden from assistive technology.<br>6. Given a phone in portrait, when the ride screen is shown, then the map shrinks with the other panels and stays at least 44 × 44 px as a target, or is replaced by a map button. |
| `L2-034` | `L1-013` | **Full map.**<br>1. Given the picture-in-picture map, when the rider taps it or presses Enter or Space on it, then a larger map opens over the ride showing the whole loop, the part ridden this lap, the rider's position, the lap and the place name.<br>2. Given the larger map is open, when the ride goes on, then the ride, the target resistance and the clock are not affected and the rider's position keeps moving.<br>3. Given the larger map is open, when the rider presses Escape, taps outside it or uses its close button, then it closes and focus returns to the picture-in-picture map.<br>4. Given the larger map, when it is open, then it traps focus, and its close button is at least 44 × 44 px.<br>5. Given `prefers-reduced-motion: reduce`, when the map opens, closes or turns with the rider, then it does so without animation. |

## Diagrams

### System context

The map is drawn on the device from the scenery's own data; no map service is involved.

![C4 system context: map of the ride](diagrams/c4-context.png)

### Containers

The map is part of the lazy `@quest/world` library and reads the scenery's `map.json` from the same origin.

![C4 container view: map of the ride](diagrams/c4-container.png)

### Components

The inset draws from the scene’s frame distance. The full map samples the same motion source independently.

![C4 component view: map of the ride](diagrams/c4-component.png)

### Class structure

Both views share one `MapLayerCache`, so the street map is drawn once per ride.

![Class diagram: map of the ride](diagrams/class-structure.png)

### Behaviour — draw the picture-in-picture map

The street map is cached once; each frame crops and turns it around the rider and draws the ridden part, which starts again when the scenery loops (L2-033).

![Sequence diagram: draw the picture-in-picture map](diagrams/sequence-inset.png)

### Behaviour — open and close the full map

Activating the inset opens the full map over the ride, which goes on underneath; Escape, a backdrop tap or Close returns focus to the inset (L2-034).

![Sequence diagram: open and close the full map](diagrams/sequence-full-map.png)

The [unpublished Magic Patterns design](https://www.magicpatterns.com/os/gJjMTvJ5Lv7VoxRN41wBc9?file=wiXmwBFdZpgZqBiqpP19Lx)
uses the actual Lakeside loop and shoreline. Activate the small map to review the full map.

Refresh the inset and full map with `node docs/mocks/generate/lakeside.mjs` after changing Lakeside. Both use the shipped shoreline and loop with the marker a third of the way around. The inset rotates to keep the rider facing up. The full map keeps north up and fits the whole path.
