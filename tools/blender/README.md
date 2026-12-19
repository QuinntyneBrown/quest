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

## How a scenery is put together

- **The path** is a closed loop laid from the scenery file (`path`): its centre, its size, how
  square it is and how many points. The app joins the points with a smooth curve and takes the
  rider round it for as long as the ride lasts.
- **The land** is a grid whose height is a function of place: level by the path, rolling in the
  park, rising to a rim far off so the world has an edge. Lakeside has a shore along one side and
  a beach coming up out of the water.
- **What stands on it** is made by small builders (`willow`, `round_tree`, `rock`, `box`) placed
  from the scenery file's `seed`, so a build is the same every time.
- **Groups.** Every part hands its faces to one of four groups (`Land`, `Trees`, `Props`, `Water`),
  each joined into one mesh, so the app draws the whole scenery in four draw calls.
- **Baked light.** Each group's colours are multiplied by how far each vertex faces the sun, over
  an even sky light. The app draws the scenery unlit, which is the cheapest thing a low-power
  tablet can draw. Colours are written in the linear values glTF holds.

## Kept from Telo Ride 1, and left behind

The approach is the one in `tools/blender/build_course.py` of `QuinntyneBrown/ride-one`: geometry
from a script, colour and light in the vertices, a few meshes by kind. The code is new: Telo Ride
1 builds a course from a class's plan, and Quest builds a place with a looping path.

Not done here, and worth doing as sceneries grow:

- **No textures, so no KTX2.** There is nothing to compress yet. A scenery that needs a texture
  brings KTX2 and its transcoder with it.
- **No quantisation or meshopt.** Lakeside is 694 kB as written (36,513 triangles). Telo Ride 1's
  `pack_glb.py` and `meshopt_glb.mjs` cut a file like it to about a third.
- **No chunks.** The whole scenery is drawn every frame. A larger one should be cut into pieces
  the app draws only near the camera.
