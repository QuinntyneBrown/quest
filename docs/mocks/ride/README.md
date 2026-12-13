# Quest · Waterfront loop

A runnable ride-screen design study for the Telo family. All the scenery, animation and controls run locally. This is a self-contained prototype. It has no account, Bluetooth link, trainer control or cloud sync.

## Ride

Open **Quest.html** in Chrome or Edge with WebGL 2 and hardware acceleration. The file includes its fonts, Three.js, Blender models, textures and photographs. No internet connection is required to ride.

From a fresh checkout, run these commands in `docs/mocks/ride` with Node 22 or 24 and npm.

```sh
npm ci --ignore-scripts
npm start
```

The build runs the bundled esbuild executable directly, so install scripts can stay disabled. Open [the local ride](http://127.0.0.1:4260/). The development server listens only on the loopback interface. Restart it after edits. To regenerate the portable file, run `npm run build` and open `.cache/Quest.html`. The portable page restricts its resource requests to embedded data.

The initial view previews a simulated rolling start. Distance and time begin at zero. Press **Start ride** to move. Open **… → Workout** for an eight-minute interval session or a one-lap pace challenge against the blue cyclist. Your first opponent rides at 30 km/h. Save a completed challenge and your best saved lap sets the pace next time. The blue rider cruises independently in free ride.

| Action | Touch or mouse | Keyboard |
| --- | --- | --- |
| Start, pause or resume | Centre button | Space |
| Change resistance | Minus or plus | Up or down |
| Move across the trail | Automatic steering | Left or right |
| Sprint | Tap power for six seconds, tap again to cancel | Hold S |
| Change perspective | Camera | C |
| Toggle tyre and wind audio | Speaker | M |
| Full screen | Corners | F |
| Finish or change workouts | More menu | Esc |
| Inspect lap and terrain | Map | Tab and Enter |
| Set time, distance or days per week | Ride goal | Tab and Enter |

Choose **… → Finish ride → Save simulation** to count a day. The weekly view counts distinct local calendar days from Monday. Recent rides appear under **Ride goal**. This prototype keeps the last 180 saved summaries in browser storage. Moving the HTML file, switching browsers or clearing site data can reset the history. Use the same localhost address for consistent storage. Changing workout type resets an unfinished session.

## Course and art

The 3.03 km loop is a compressed interpretation of Jack Darling Memorial Park and the surrounding Mississauga waterfront. It heads along Lake Ontario, turns inland near Richard’s Memorial Park, then returns through Lorne Park and the prairie. The route, relief, city scale, shore, signs and street diagram are art-directed. It is unsuitable for real navigation. The loop excludes the Rattray Marsh boardwalk.

Blender 4.5.3 was used for the source kit in [art/JackDarling.blend](art/JackDarling.blend). Recreate the kit and GLB with `blender -b -t 4 --factory-startup --python-exit-code 1 -P art/park.py` from this folder. This overwrites the two generated art files. In the Blender file the pieces sit apart for inspection. Three.js places and batches them on the course. The cyclists and trees are procedural meshes created at runtime.

The bike model integrates crank power against drag, rolling resistance and slope. Wattage, heart rate and other sensor readings are synthetic. The six zones are relative to the configured threshold power. The ride uses adaptive resolution, streamed visibility for course sections, instanced park objects and distant tree silhouettes. [Design notes](DESIGN.md) describe the display. [Sources and rights](SOURCES.md) list the references, licenses and attributions.
