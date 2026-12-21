# Detailed journeys

Each journey in [`journeys.md`](journeys.md) is split into vertical slices of 4 days or fewer,
in the same order.

Estimates are working days for one intermediate developer, made from
[`specs/L2.md`](specs/README.md), the mocks and the detailed designs. **% complete** is 100% once
a slice is merged into `main`; each slice sets its own row, and the totals, when it finishes (see
[`lessons-learned.md`](lessons-learned.md)). **Requirements** names the L2s a slice proves.

| #   | Slice | Description | Days | Journey | Requirements | % complete |
| --- | ----- | ----------- | ---- | ------- | ------------ | ---------- |
| #21 | Angular workspace | Build and check the static app in CI | 3 | Foundation | L2-028 | 100% |
| #22 | Playwright harness | Isolate Bluetooth and browser traffic | 3 | Foundation | Enabling work | 100% |
| #23 | Design system | Extract components and check colour pairs | 3 | Foundation | L2-026, L2-027 | 100% |
| #24 | Global foundations | Ship tokens, self-hosted fonts, the reset and utilities | 2 | Foundation | L2-026, L2-027 | 100% |
| #25 | Protocol codec | Encode and decode the Echelon frames | 2 | Foundation | L2-001, L2-009 | 100% |
| #26 | Bike link and simulated bike | Define the link and clock contracts and run them against a simulated bike | 3 | Foundation | L2-001, L2-002 | 100% |
| #27 | Device database | Open the IndexedDB schema and test it against an in-memory fake | 2 | Foundation | L2-014 | 100% |
| #28 | App shell | Lazy routes, the header, the not-found page and view transitions | 3 | Foundation | L2-020, L2-028 | 100% |
| 007 | App fullscreen | Keep fullscreen available across pages and dialogs | 1 | Foundation | L2-038 | 100% |
| #85 | Library entry points | Import the libraries by concern so lazy code stays lazy | 1 | Foundation | L2-028 | 100% |
| #29 | Who's riding | Ask who is riding, list the riders, keep the chosen one | 3 | Choose who's riding | L2-030 | 100% |
| #30 | Add a rider | Add a rider by name, refusing empty, long and duplicate names | 2 | Choose who's riding | L2-030 | 100% |
| #31 | Rider switch | Show who is riding on every screen before a ride and keep riders apart | 2 | Choose who's riding | L2-030 | 100% |
| #32 | Unsupported browser | Say that riding needs Chrome or Edge and offer no Connect | 1 | Open in an unsupported browser | L2-001 | 100% |
| #33 | Connect the bike | Pair over Web Bluetooth from ride setup and show the bike connected | 4 | Connect the bike | L2-001 | 100% |
| 004 | Discover by ECH name | Match a bike without its control UUID in the advertisement | 1 | Connect the bike | L2-001 | 100% |
| #34 | Keep the link alive | Send a keepalive each second and release the link on leaving | 2 | Connect the bike | L2-002 | 100% |
| #36 | Route definition | Ship the five routes, validate them at build time and expand them into laps | 3 | Choose a route | L2-004, L2-005 | 100% |
| #37 | Route list | List the routes on the home page with their length, laps and profile | 3 | Choose a route | L2-006 | 100% |
| #38 | Route details | Show a route's profile and laps, and take it to ride setup | 3 | Choose a route | L2-006 | 100% |
| #39 | Ride engine | Run a ride on the clock: start, each second, each segment, the finish | 3 | Ride a route | L2-011, L2-005 | 100% |
| #40 | Target resistance | Set the bike to each segment's target and release it when the ride ends | 2 | Ride a route | L2-009, L2-010 | 100% |
| #41 | Ride screen | Show the clock, the lap, the segment, what is next and the resistance | 4 | Ride a route | L2-009, L2-005 | 100% |
| #42 | Pause and end | Pause and resume a ride, or end it early after asking | 2 | Pause, resume or end a ride | L2-011, L2-010 | 100% |
| #35 | Reconnect | Pause the ride when the bike drops, look for it for 60 seconds and resume | 3 | Recover a dropped bike | L2-003 | 100% |
| 006 | Riding on tablet | Fit the cockpit, toggle fullscreen and disconnect | 3 | Ride a route | L2-026, L2-011, L2-033, L2-038, L2-039 | 100% |
| #43 | Segment cue | Cue each segment start with its kind and target, then settle | 2 | Ride a route | L2-032 | 100% |
| #44 | Intensity control | Scale work segments with a thermometer from 1 to 10 and log each change | 3 | Change the intensity | L2-024, L2-025 | 100% |
| #45 | Power model | Estimate power from cadence and resistance and show the live stats | 1 | Record rides on the device | L2-012 | 100% |
| #46 | Record a ride | Write one sample a second to the device and close the record with its summary | 3 | Record rides on the device | L2-013 | 100% |
| #47 | Keep rides | Keep a ride cut short by a reload as ended early, and save with no network | 2 | Record rides on the device | L2-014, L2-029 | 100% |
| #48 | Ride history page | List the current rider's rides, newest first, with a filter by route | 2 | Browse ride history | L2-014, L2-030 | 100% |
| #49 | Work energy and the personal best | Pick the rider's own best finished ride on a route and show it | 3 | Race your best and the household | L2-015 | 100% |
| #50 | Ahead or behind, live | Say during the ride whether the rider is ahead of or behind their best, and by how many kJ | 3 | Race your best and the household | L2-016 | 100% |
| #51 | Ride summary | Show what a ride came to after it ends, and any past ride read-only | 3 | Review a ride | L2-013, L2-015, L2-025 | 100% |
| #52 | Progress over time on a route | Show the rider's work energy on a route by date as a trend and a list, with the best marked | 2 | Browse ride history | L2-017 | 100% |
| #53 | Leaderboard and moving up | Rank the device's riders by their best on a route, and name a new place on the summary | 3 | Compare on the leaderboard | L2-031 | 100% |
| #54 | Choose a scenery | List the sceneries as option cards, keep the rider's choice and use it for the next ride | 2 | Choose a scenery | L2-007 | 100% |
| #55 | Choose the rider's look | Offer eight looks named in words, keep the rider's choice and draw them with it | 2 | Choose a look | L2-018 | 100% |
| #56 | Scaffold @quest/world | Add the lazy 3D library: renderer, looping path moved by cadence, and disposal | 4 | Ride through 3D scenery | L2-019, L2-008 | 100% |
| #57 | First scenery: Lakeside | Build Lakeside Park with the asset pipeline and draw it from the app's own files | 4 | Ride through 3D scenery | L2-019, L2-008 | 100% |
| #58 | Rider figure | Draw the chosen look as a 3D rider whose cranks turn at the bike's cadence | 3 | Ride through 3D scenery | L2-019, L2-018 | 100% |
| #59 | Sceneries: Alpine Pass and Coastal Cliffs | Build two more sceneries through the pipeline, with paths that climb and fall | 4 | Ride through 3D scenery | L2-008, L2-019 | 100% |
| #60 | Sceneries: Canyon, Forest and City | Build the last three sceneries through the pipeline | 4 | Ride through 3D scenery | L2-008, L2-019 | 100% |
| #61 | Quality governor and reduced motion | Step quality down before frames drop and back up with room; no camera sway under reduced motion | 3 | Ride through 3D scenery | L2-021, L2-020 | 100% |
| Rider | Road cyclist | Fit the local animated body and bike | 2 | Ride through 3D scenery | L2-018, L2-019 | 100% |
| Light | Scenery detail | Light the road, sky, water and surroundings | 3 | Ride through 3D scenery | L2-019, L2-021 | 100% |
| #62 | Draw the ride map in the mocks | Inset and full map drawn for each form factor. Rider confirmation pending in the release checklist | 2 | Follow the ride map | L2-033, L2-034 | 80% |
| 002 | Align map mocks | Use Lakeside geometry and open the full map from either inset | 1 | Follow the ride map | L2-033, L2-034 | 100% |
| #63 | Picture-in-picture map | Show a small map with the loop, the part ridden this lap and the rider, drawn from a cached layer | 3 | Follow the ride map | L2-033 | 100% |
| 003 | Synchronise inset motion | Draw at the same distance as each scene frame | 1 | Follow the ride map | L2-033 | 100% |
| #64 | Full map dialog | Open the whole loop over the ride, with the part ridden, the rider, the lap and the place | 2 | Follow the ride map | L2-034 | 100% |
| #65 | Playlist page | Add a YouTube video by its address, refuse anything else, remove and reorder, kept on the device for each rider | 4 | Manage the playlist | L2-022 | 100% |
| #66 | Import a YouTube playlist | Append the videos in order | 2 | Manage the playlist | L2-022 | 100% |
| #67 | Play the playlist | Load and release the player with the ride | 4 | Watch videos while riding | L2-023 | 100% |
| #68 | Player controls | Move, hide and control playback and handle offline rides | 3 | Watch videos while riding | L2-023 | 100% |
| #69 | Content security policy | See [issue](https://github.com/QuinntyneBrown/quest/issues/69) | 2 | Platform quality | L2-029 | 100% |
| #70 | Form factors | See [issue](https://github.com/QuinntyneBrown/quest/issues/70) | 3 | Platform quality | L2-026 | 100% |
| #71 | Accessibility | See [issue](https://github.com/QuinntyneBrown/quest/issues/71) | 3 | Platform quality | L2-027 | 100% |
| #72 | Heap and budgets | See [issue](https://github.com/QuinntyneBrown/quest/issues/72) | 2 | Platform quality | L2-028 | 100% |
| #73 | Static host configuration | See [issue](https://github.com/QuinntyneBrown/quest/issues/73) | 2 | Deploy Quest | L2-029 | 100% |
| #74 | Azure host setup | See [issue](https://github.com/QuinntyneBrown/quest/issues/74) | 2 | Deploy Quest | Enabling work | 50% |
| #75 | Azure deployment workflow | See [issue](https://github.com/QuinntyneBrown/quest/issues/75) | 2 | Deploy Quest | Enabling work | 90% |
| #76 | Offline startup | See [issue](https://github.com/QuinntyneBrown/quest/issues/76) | 3 | Deploy Quest | L2-035 | 100% |
| #77 | Release checklist | See [issue](https://github.com/QuinntyneBrown/quest/issues/77) | 1 | Deploy Quest | Enabling work | 100% |
| 001 | Versioned local releases | Start with Windows and deploy completed issues | 3 | Deploy Quest | L2-036 | 100% |
| 005 | Home Wi-Fi | Open the local release on a tablet with trusted HTTPS | 2 | Deploy Quest | L2-037 | 100% |
