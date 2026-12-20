# Building a scenery

A Quest scenery is built in Blender by a script, from a small file that names it.

```
blender --background --factory-startup --python tools/blender/build_scenery.py -- tools/blender/sceneries/lakeside.json
```

Blender 5.3 was used. It writes, under `frontend/projects/quest/public/scenery/<id>/`:

| File | What it is |
| --- | --- |
| `<id>.glb` | The scenery the app draws: glTF binary, +Y up, coloured by vertex with its lighting baked into the colours. No textures, no normals, no materials. |
| `path.json` | The looping path the rider follows, as points in the app's coordinates, and the sky's colour and haze. |
| `map.json` | The loop and the shoreline from above, for the ride map. |

Add `--blend <file>` to save the Blender scene as well, to look the scenery over. The scene is not
kept in the repository: it is made again by the script. A change made by hand in Blender is lost
on the next build, so change the script or the scenery file.

To make the app use a built scenery, give its entry in
`frontend/projects/quest/public/scenery/index.json` an `assets` folder
(`"assets": "scenery/lakeside"`). A scenery with no `assets` is ridden through the stand-in.

## The sceneries

| Scenery file | Theme | What it is |
| --- | --- | --- |
| `sceneries/lakeside.json` | `lakeside` | A park beside a lake: willows, rocks on the shore, benches and lamps, a skyline across the water. Level. |
| `sceneries/alpine.json` | `alpine` | A high meadow ringed by granite and snow: firs, boulders, marker posts and two huts. Climbs and falls, 4.9% at its steepest. |
| `sceneries/coast.json` | `coast` | A cliff-top above the sea at golden hour: gorse, a fence, sea stacks, a lighthouse and its cottage. 6.1% at its steepest. |

| `sceneries/canyon.json` | `canyon` | A road along the floor of a red-rock canyon at dusk: stepped walls, cacti, sage and boulders. |
| `sceneries/forest.json` | `forest` | A trail through old pines in morning mist: tall firs close by, ferns, logs and mossy rock. |
| `sceneries/city.json` | `city` | A riverside road at night: lit towers, street lamps and a railing along the quay, a skyline over the water. |

Each is between 27,000 and 41,000 triangles and between 520 and 860 kB. A scenery file names its `theme`, the class in
the script that lays its land and what stands on it; what the themes share is `Scenery`. A new
scenery of an existing theme is a new file; a new kind of place is a new theme.

Every loop is ridden anticlockwise seen from above, starting on its west side heading south, so
water to the west is on the rider's right, clear of the cockpit's panels on the left of the
screen. The path takes the land's own height, smoothed, and the land eases to the path.

## How a scenery is put together

- **The path** is a closed loop laid from the scenery file (`path`): its centre, its size, how
  square it is and how many points. The app joins the points with a smooth curve and takes the
  rider round it for as long as the ride lasts.
- **The land** is a grid whose height is a function of place: level by the path, rolling in the
  park, rising to a rim far off so the world has an edge. Lakeside has a shore along one side and
  a beach coming up out of the water.
- **What stands on it** is made by small builders (`willow`, `round_tree`, `rock`, `box`) placed
  from the scenery file's `seed`, so a build is the same every time.
- **Groups.** Every part hands its faces to one of five groups (`Land`, `Trees`, `Props`, `Glow`,
  `Water`), each joined into one mesh, so the app draws the whole scenery in at most five draw
  calls. `Glow` is what gives light of its own, a lamp or a lit window: it keeps its colour
  whatever the hour, where the others take the scenery's light.
- **Baked light.** Each group's colours are multiplied by how far each vertex faces the sun, over
  an even sky light, and by the colour of the hour (`light` in the scenery file: Coastal Cliffs
  has a low, warm sun). The app draws the scenery unlit, which is the cheapest thing a low-power
  tablet can draw. Colours are written in the linear values glTF holds.

## Kept from Telo Ride 1, and left behind

The approach is the one in `tools/blender/build_course.py` of `QuinntyneBrown/ride-one`: geometry
from a script, colour and light in the vertices, a few meshes by kind. The code is new: Telo Ride
1 builds a course from a class's plan, and Quest builds a place with a looping path.

Not done here, and worth doing as sceneries grow:

- **No textures, so no KTX2.** There is nothing to compress yet. A scenery that needs a texture
  brings KTX2 and its transcoder with it.
- **No quantisation or meshopt.** The six sceneries are 4.2 MB as written. Telo Ride 1's
  `pack_glb.py` and `meshopt_glb.mjs` cut a file like it to about a third.
- **No chunks.** The whole scenery is drawn every frame. A larger one should be cut into pieces
  the app draws only near the camera.
## Road rider

The bundled riders/rider.glb comes from QuinntyneBrown/ride-one at 5831b83fb0eaafa9694fdb7f58c409cb49da20dc (frontend/projects/ride/public/riders, tools/blender/rider.py). Keep its rig, clip timing, vertex markers and kit UVs together.
