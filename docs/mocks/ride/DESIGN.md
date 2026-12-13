# Riding screen

![Opening ride near the shoreline](ride.jpg)

## What a rider needs at a glance

The uninterrupted centre shows the cyclist, the surface ahead and upcoming bends. A glance left shows the effort needed right now. A glance up shows progress over the whole ride. The map and goal stay on the right. Resistance, audio and camera controls stay within reach along the bottom. The main action stays in the same location across start, pause and resume.

The power bar shows six zones. The white marker and text label carry the same information as the colour. The grade, map, progress ring and skyline respond to the same course position. The rider can open a larger map or change a goal without losing distance while reading.

## Visual system

The [tokens](assets/tokens.css) and [control styles](assets/ui.css) belong to this study. The slanted Quest wordmark and split Q are proposals. The Telo mark appears on the riding kit.

| Role | Choice | Reason |
| --- | --- | --- |
| Effort and speed | Barlow Condensed 600 | Large numerals leave room for units and the road. |
| Controls and labels | Inter variable | The same family handles small labels, large touch controls and summaries. |
| Action | Lime on charcoal | The current ride action stays distinct from alerts and scenery. |
| Sensors | Coral heart and cyan rotation | Colour and symbols separate the two readings. |
| Surface | Translucent charcoal with a fine light edge | Maintains contrast from tree shade to bright water. |
| Motion | Crank and wheel rotation, lean, water glints | Cadence and distance each control the appropriate moving parts. |

On a landscape tablet the primary stats occupy the top centre. In portrait the stats run across the display, effort sits beside the map and resistance sits beside the goal. Short landscape displays use a compact play control. All workouts start on demand and pause in a hidden tab. The camera has no automated cuts or shake.

## State guide

| State | How to inspect it |
| --- | --- |
| Preparing, ready | Open the ride. The willow photo covers loading until the first complete frame. |
| Riding, paused | Press Space twice. Position and effort remain visible on pause. |
| Sprint | Tap power. A second tap cancels the six-second burst. |
| First person, wide chase | Cycle the camera button. |
| Course overview | Tap the map for the full lap and elevation. |
| Workout | Open the menu, then Workout. Select intervals or the pace challenge. |
| Goal reached | Set a target of 0.1 km and ride 100 m. |
| Weekly progress | Open the goal panel before and after saving a ride. |
| Summary, discard, save | Finish from the ride menu. Review time in zones, continue riding, save, or confirm discard. |
| Storage unavailable | A failed write keeps the ride in memory and reports the limitation. |
| Renderer unavailable | If WebGL 2 cannot start the screen offers a reload. |

## Scope and checks

This is a standalone WebGL 2 study using Three.js. It can be evaluated before choosing the production Angular component boundaries or WebGPU renderer. The park is interpretive. The sources and the two photographs included with the build are listed in [SOURCES.md](SOURCES.md).

The browser review covered the opening view, touch and keyboard controls, both additional cameras, the map, workout selection, a short goal, saving and reopening a ride summary in recent history. The engine was also advanced through one simulated hour and an interval session independently of rendering. These checks do not establish frame rates on a particular bike tablet or the accuracy of a trainer.
