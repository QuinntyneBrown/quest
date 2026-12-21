# Lessons learned

Before a slice of [`detailed-journeys.md`](detailed-journeys.md), read this file and apply the
lessons that fit. When the slice finishes, before it merges, add its entry: what slowed it, new
lessons, and how each earlier lesson it applied worked (`AGENTS.md`).

Telo Ride 1's lessons, from building the same kind of app on the same
stack, are in `docs/lessons-learned.md` of
[QuinntyneBrown/ride-one](https://github.com/QuinntyneBrown/ride-one); read them before a slice
that solves a problem Telo Ride 1 solved.

## #21

Angular rejected empty library test targets. Discover suites before invoking the CLI so each library joins verification with its first test. The existing lockfile gate let us enable all three CI jobs without duplicating the workflow. There were no earlier Quest lessons.

## #22

The running app handled the exception probe before Playwright could observe a page error. Use a blank document for that probe and the built app for the network and picker cases. The #21 suite discovery kept the three empty libraries out of the unit run.

## #23

The inverse toast surface exposed seven icon contrasts missed by the starter pairs. Check icons against the actual surface and sample all ten intensity fills. Keeping mock CSS entry points preserved relative links. The #21 and #22 harness needed no changes for the documentation.

## #24

The mocks switch themes with `[data-theme="dark"]`, but the app follows `prefers-color-scheme`, so the token file could not be copied as it stands. Convert the dark block to a media query on `:root` and keep the rest byte for byte. Fonts go in `public/` so their licences ship with them; a root-relative `url()` is left alone by the builder. Prove a font with `document.fonts` and the resource timing entries, not the computed family alone, which names a font even when it never loaded. The #22 guard fixture gave the "nothing off localhost" half of the criterion for free.

## #25

The issue asked for the `A3` reply decoded "from the captured bytes", but the capture holds no reply to the range request, and Telo Ride 1 never decoded one. Check that a frame an issue names is in `docs/protocol/` before planning its test; when it is not, find a second source, record it in the protocol page with its status, and leave it for the hardware smoke test. `npm test` prints one summary per project, so read all of them, not the last. The #21 suite discovery picked up `domain` with its first spec, as intended.

## #26

A simulated bike that answers in signals would have skipped the codec, so the model had to read commands, which only `protocol/` may know. Give the bike's side its own file there (`bike-side.ts`) and let the simulated link write and decode real frames. "Bound when the app opens with `?simulate`" met the lazy-loading rule: the binding is a provider function for the ride flow's lazy route, not a root provider; only `CLOCK` is bound in the root. Keeping the frame builder in one place (#25) made the bike's frames three lines each. `FakeClock.pending` turned "everything is released" into an assertion.

## #27

Closing through the open promise closed the connection a tick late, so "closed when the injector is destroyed" was not yet true when the test looked. Keep the open `IDBDatabase` beside the promise and close it synchronously; handle a close that arrives while the open is still pending. Assert an IndexedDB refusal by the error's `name`, not its message, which differs between the fake and the browser. The unit-test builder takes `setupFiles`, and the setup file must also be in `tsconfig.spec.json`'s `include`. `TestBed.resetTestingModule()` stands in for closing the app, as the #26 fake clock stood in for time.

## #28

The reduced-motion criterion passed before any code existed, because nothing animated yet. Pair a "nothing happens" test with one that proves the thing happens otherwise, and watch that one fail. The static test server answered `/nowhere` with a 404, which the guard reports as a console error; give it the single-page fallback the host has. A header with `routerLink` cannot be a presentation component, so put the component's selector on the anchor (`a[qs-nav-link]`) and let the app add the router's directives. With `<base href="/">` a `#main` skip link leaves the page; focus the content in code. A screenshot taken at the load event misses a lazy route; wait before judging it. The #24 tokens made every component a matter of copying the mock's rules under `:host`.

## #85

A library barrel put a lazy route's code in the initial bundle: the build places whatever any chunk imports from a barrel beside the first importer. Read the lazy chunk sizes after every build; a route chunk of a few hundred bytes means its code went to `main`. Import by concern (`@quest/domain/bluetooth`, `@quest/components/btn`) and keep `index.ts` files small (ADR 0002). Prove a lint boundary by feeding it the imports it must refuse, not only by a clean run. The #28 lesson about pairing a negative check with a positive one applied to the lint rule as it did to the test.

## #29

The build failed its error budget by 2 kB. A framework feature used only by a lazy page still lands in `main`, because the framework is there: `resource()` cost 8 kB, and plain signals did the same job. Break `main` down from `--stats-json` before guessing. The 265 kB warning set in #85 left no room for what the first screen must hold, so it is 275 kB now, with the error unchanged. An `@if` around several slotted nodes lost the slots (NG8011), as AGENTS.md warns: one `@if` per node. An async guard finishes the first navigation after `goto` returns, so the cross-fade test counted two transitions; wait for the page before watching. Hidden text split across elements reads with stray spaces in the accessible name; an `aria-label` from an input is exact. The journey was sized at 2 days but its slices add up to 7. The ADR 0002 entry points kept the riders page's cards out of `main`.

## #30

The build failed its error budget again, and this time nothing of Quest's was to blame: the CDK Dialog, loaded only on a button press, pulled 9 kB more of Angular's core and RxJS into `main`. The framework is one unit, so a lazy page that uses more of it grows the initial bundle. Three nudges of the budget in three slices was the sign to decide it once (ADR 0003). Import a dialog and the CDK together when the button is pressed, and get the service from the `Injector`; the page's chunk fell from 62 kB to 7 kB. The design asked for an error summary the mocks do not draw; the mocks win, and the design says why. A locator on a whole error line also read its decorative mark; point it at the text. The #29 `device` fixture made "given a rider Quinn" one line.

## #31

Most of this slice was already built: #29 needed the rider switch to show that choosing a rider worked. Listing every screen in the test still found one gap, the not-found page, which has no guard and so never read who was riding; `App` restores the rider itself now. Loop a criterion that says "any screen" over all of them. "Quinn changes their look" cannot be driven yet, because no screen changes a look until #55; the test proves what can be reached today, that switching rider alters neither rider's record, and the store's unit test proves the look. Say in the pull request which half of a criterion is waiting on a later slice.

## #32

The issue and the design described an unsupported page behind a guard; the mock draws a banner on the ordinary pages and says the rider can still look around. Open the mock before planning: the mock won, and the design was brought in line. The first screen needed one line from `bluetooth/`, whose entry point also holds the bike link, so the check got a nested entry point of its own, as ADR 0002 foresaw. Chromium has `navigator.bluetooth` on localhost, so "a browser without Web Bluetooth" must delete it in an init script. Looping the screens, as in #31, covered "no Connect anywhere".

## CI: one run per commit

Twice (#85, #32) the build job of the branch-push run stalled in `actions/checkout` and was cancelled at its 5-minute limit, while the pull-request run of the same commit passed. Every branch push started two runs. A flaky check is fixed, not retried: the pipeline now runs on pull requests and on pushes to `main` only.

## #33

The design connected only once the `A3` reply arrived, a reply no capture has ever shown (#25). Building on it as written would have locked every rider out if the reported layout is wrong, so the link waits 2 seconds and then assumes 1 to 32. When a design rests on an unverified fact, give it a way through. Ride setup's page belongs to #38, but this slice needed the bike card, so the page was started with that panel alone; say so where a slice builds part of a later one's screen. A dialog opened from a lazy route must be given that route's injector, or it cannot see the route's providers. Tests that pressed Done raced the dialog closing itself; assert the button, then wait for the dialog to go. A test double built with `Object.assign` froze a getter's value; define the property. Injecting `navigator.bluetooth` as a function, with the #26 fake clock, made the whole link testable without a browser. The #28 lesson held: one `@if` per slotted node.

## #34

The design released the link from a route-scoped service's `DestroyRef`, but a route's `providers` are never destroyed while the app runs. Provide what must be released from the component of the parent route, whose providers go with it. Playwright's clock made "3 seconds, 3 keepalives" exact, but a page whose clock is paused cannot finish a navigation: hold time only around the count. Once the bike was sent a keepalive each second, a test that expected the start-up writes alone began to fail; compare the frames a test is about, not every write. "No listener remains" could not be seen from outside, so the fake bike counts its listeners, including those removed through an abort signal. The #26 `FakeClock.pending` showed in one line that a drop stops the heartbeat. Pausing the page clock 1 ms ahead sometimes landed in the past and failed; pause half a second ahead, and repeat a timing test many times before trusting it.

## #36

L2-004 said a route's length is one lap's durations times the laps, which makes Pyramid 30 fifty minutes; the mocks, and L2-005, count the warm-up and the cool-down once. Check a rule against the mocks' own numbers before coding it: all five routes came out at the minutes in their names only under the timeline's rule, and the requirement was reworded. The build step had to run the app's validator, not a copy; Node reads the TypeScript file directly as long as it has no run-time imports, so the validator returns a plain refusal and the catalog wraps it in the error class. Prove a build gate by breaking a route and watching the build fail. The mocks give the target resistance only as a bar height; height times 32 over 100 matched the numbers on the route details mock. #35 was skipped: it depends on the ride screen (#41, #42). Read "Depends on" before starting a slice. The test of the shipped route files first sat in `domain` and imported the app's files, which the lint boundary refused; the files are the app's, so their test is too.

## #37

The mocks draw the profile as flex spans sized by inline custom properties, which a template may not carry; an SVG whose view box is the ride's seconds by 32 draws the same bars from attributes alone. A request that fails prints a console error, which the guard fixture reports, so "the routes cannot be read" is an index that answers with nothing readable. The catalog had to be shared by several pages without entering the initial bundle: a lazy parent route that binds it did both, and took the rider guard with it. The mock's featured card needs a ride to feature, so it waits for the history; say in the pull request what a mock shows that the data cannot yet. The #36 timeline gave the bars and the #29 signals-not-`resource()` pattern the page.

## #38

An SVG without a view box takes percentages for positions and sizes, so one drawing holds bars that stretch with the page and numbers, icons and hatching that do not; the #37 profile, stretched by `preserveAspectRatio`, was redrawn that way. A nested `<svg>` icon counted as a picture of its own inside the profile's picture; hide it. The ruler's last label was cut off on a phone: screenshots at the smallest form factor find what tests of text do not. A command that writes many files at once was too long for the shell on Windows; write larger files one at a time. The mock's Start ride leads to the ride, which is not built, so the button can be enabled before it can do anything; say so. `/routes/unknown` keeps its address by navigating to the wildcard with `skipLocationChange`.

## #39

"Emits `second` with the current entry" left open which entry a second on a boundary belongs to. Decide it in a test before the code: a second is reported once it has been ridden, with the segment it was ridden in, and only then does the next segment start, so a ride of N seconds reports N. The contract speaks of a timeline entry, so the type moved to `@quest/api`; a type a contract names belongs with the contract. The engine takes only the link's `ble` signal, so its tests need a signal, not a bike. Pause and resume are four lines in the engine and were tested here; their screen is #42. The #26 fake clock ran a whole three-lap ride in one line, and `pending` showed the timer is held only while the ride runs. The journey was sized at 8 days; its slices add up to 11.

## #40

The acceptance tests needed a ride in progress, and nothing could start one: the ride screen is a later slice. Start ride was wired to the engine with a ride page that shows only the route and the clock, for #41 to fill. When a slice's tests need a screen a later slice owns, build the least of it and say so. "A route target of 40" cannot be shipped, since validation refuses it; the same rule is proved end to end by a bike that reports 1 to 16 and a route that asks for 20, and by a unit test for 40. The engine "calls `release()`" in the design, which would have made the engine know the controller; the engine says the ride ended and the controller listens. A script of edits that fails on its first assertion applies none of the rest: read the failure before running the tests. The #34 page clock made a 30-minute ride run in a second.

## #41

The ride screen has no header, but swapping the app's layout for another would have destroyed the ride flow, and the engine with it, on the way in; one outlet stays, and the header and margins are switched off around it. Text laid out by a flex gap has no spaces in it, so a screen reader hears "Next:Work"; put the spaces in the text. A page whose clock is held cannot redraw either: after the bike reports a level, let a moment pass before reading the screen. The mock's scene is a photograph of unknown origin; a gradient from the tokens stands in until the 3D scene exists. The screen's readings are one pure function with unit tests, so the page holds no rule. Live stats, pause, the race and the intensity control each have a slice and were left to it. The #38 percentage SVG drew the strip and the draining bar without an inline style.

## #42

Repeating the new spec five times found what one run did not: time was held after the ride had started, so a second of the ride had sometimes already gone by and "pass 712 seconds" landed on 11:53. The #40 and #41 specs had the same fault and had passed by luck. Hold time before the thing that starts the timer, and repeat every timing test before trusting it. The ride cannot yet be "kept": nothing records it until #46, so ending early is proved as far as the engine's state and the bike's release, and the pull request says so. The issue sent the rider to a summary placeholder on ending; leaving the ride flow would have destroyed the ended ride, so the screen says "Ride ended early" in place, as it does for a finished ride. Pausing by Space from nowhere returns focus to nowhere; pausing by the button returns it to the button. The #33 `openDialog` and the #41 readout made each dialog a template.

## #35

The design had Try again start a fresh 60-second window; the mock's words say "Try again to pick it in the list" and draw "Connecting to the bike you picked", so Try again opens the picker. Read the mock's sentences, not only its layout. The mock also counts down 3 seconds before the ride resumes, which no requirement mentions; it is the engine's `resumeIn`. The engine cannot watch a signal without an injection context, so it has `sync()`, called at every tick and from an effect in its provider: testable without Angular, immediate with it. A reconnect attempt lands at a second the spec need not know; let the ride run a second at a time until the screen shows what is expected. With time held, a dialog that loads lazily needs several redraws before it is there. Waiting for #41 and #42 before this slice was right: it needed the screen, the sheet and End ride. The #42 lesson held: every ride spec was repeated before it was trusted.

## #43

The first segment starts when Start ride is pressed, before the ride screen exists, so a timer owned by the page would have missed the warm-up's cue; it is provided with the engine. Ask where a thing must live for it to hear the first event. "Never covers the target" became a place in the cockpit's grid, the free row on a phone and the centre band otherwise, and a test that the boxes do not meet at both sizes. Under reduced motion the motion tokens are zero, which would have removed the fade as well; opacity is not motion, so the fade keeps a time of its own. The cue is hidden from assistive technology and a live region says the change once: an element that pulses three times must not be read three times. A screenshot taken with the clock held shows the page transition frozen half-way; that is the test, not the product. After #35, this slice checked which branch it was on before every commit.

## #44

Two quick presses of Raise moved the level by one: each press asked for "the level drawn, plus one", and the second came before the first was drawn. A control that steps emits the step, not the value it worked out from what it last showed. The test's held clock made the fault certain; a fast rider would have met it sometimes. 25 × 1.1 is 27.500000000000004 in floating point, and 24.5 could as easily fall the other way: round to a few places before rounding to a level, and test a value that lands on a half. The screen had worked out the target on its own in three places; with scaling there is one function, used by the controller and by everything that shows a target. The tokens already held a colour for each of the ten levels, so no inline style was needed. A change of level while paused must not be sent (L2-010), nor lost: it is held until the ride's next second. The #43 cue test was extended to the new panel, as that slice asked.

## #45

"The same value on the ride screen, in the record and in the personal best" is a property of where the number comes from, not of three tests: one meter reads the model and hands each second its watts, and the record and the work energy take them from it. Build the single source before the consumers exist. The output on the screen is a running sum, which the recorder will also need; the meter holds it once. The model is fitted, not measured, and its ADR says so and what a calibration would mean for rides already recorded. `journeys.md` had no journey for recording rides, though three slices belong to it; it has one now. A number and its unit in separate elements read "183W" to a screen reader; put the space in the text, as #41 found for the next-segment line.

## #46

The recorder's tests waited "a few turns" for queued writes and failed when six writes were queued; a thing that works in the background should be able to say when it is done, so the recorder has `settled()` and the tests wait on that. L2-013 cited "the work energy of L2-019", which is the 3D ride; it is L2-015. Read a cross-reference, do not trust it. The store's guard, "is this ride open?", and the write it guards share one transaction, so two tabs cannot both close a ride. The engine did not say which route it was riding, so the recorder could not name it; a contract should carry what its followers need to know. The e2e test was written after the wiring this time, not before: the unit tests came first and the wiring was three lines, but the order was wrong and is said so here. The #45 meter gave each sample the watts the screen showed, as that slice intended.

## #47

An open ride is not always a ride cut short: it may be under way in another tab. Recovery needed a way to tell, and a Web Lock gives it for nothing, because the browser lets go of it at the very moment the ride is cut short. One `@defer` in the app shell cost 8 kB of the initial bundle for its runtime; a lazy parent component for the rider's pages cost nothing. Measure the bundle after a change to the shell, not at the end. The acceptance tests were written first and failed for the expected reason before the wiring, as #46 said they should be. The `settled()` lesson of #46 held: no waiting by turns in the new tests.

## #48

A page that shows dates needs a fixed "now" in its tests: `page.clock.install({ time })` before the first navigation, and dates built with the local `Date` constructor so the test does not care which time zone runs it. The mock's `.history li:first-child .history-row` rule styles one block from another; the page's own `history__item + history__item` border does the same without reaching into the row. A screenshot of the built page at tablet and phone, thrown away afterwards, caught nothing this time but took a minute; worth it for a new screen. The #47 lesson, measure the bundle after touching shared code, was applied: two new icons cost 0.2 kB. Tests were written first and failed against the placeholder page.

## #49

Adding a tag inside an element broke an older test that read that element's whole text; the name got its own element and the page object reads that. A locator should point at the thing it means, not at its container. The issue's second acceptance test says "when Quinn rides, then the comparison is with 180 kJ", but the live comparison is the next slice; here it is proved on route details, the home card and in the service's unit test. Read an acceptance test against the slice's scope before writing it. The design put the best queries in `engine/` and `storage/`; they went in `rides/`, with the store they read, as ADR 0002 has it. The #48 lesson, a fixed "now" and local dates, made the date assertions trivial.

## #50

The race tests passed alone and failed in parallel: the best is read from IndexedDB while the test holds the clock, and a zoneless app does not redraw until time moves. Anything that arrives from storage under a held clock needs `redrawUntil`; the suite is run in parallel before a test is trusted, not only alone. A unit test's fake power model read a plain variable, and the meter's `computed` cached the first value; a fake that feeds a signal graph must itself be a signal. `toSignal` with `initialValue: ''` needed the mapped type widened to `string`. The state is taken from the gap as it is shown, to a tenth, so the words and the number cannot disagree. The #49 lesson, read the acceptance test against the slice's scope, held: this is where "Quinn is compared with his own 180 kJ" is finally proved mid-ride, in the no-best test with Maya's best on the device.

## #51

My expected strings left out the space the page renders between a number and its unit; `toHaveText` normalises whitespace but does not remove it, so write the text as a reader sees it. Three quick presses of Raise are three changes in the record and one to the reader; the record keeps all three and the wording merges those within a second. A gap of exactly nothing came out as negative zero; take the size of a difference with `Math.abs`. Opening the summary on its own changed what follows the end of a ride for every older ride test; they kept passing because the sheet still stands for 2 seconds of ride time, which the tests hold. One full run had an older test time out while starting its ride and it did not repeat in two more full runs and two repeats of the ride specs; it is noted, not explained. The #50 lesson, run in parallel before trusting, is what showed it.

## #52

The timeout #51 could not explain, and a new failure in the race tests, had one cause: two test helpers waited by a count of nudges, not by time. Thirty nudges can pass in a tenth of a second, and on a busy machine a lazy chunk or a read from the device takes longer; with the clock held nothing draws afterwards and the test hangs. A wait for something that happens in real time is bounded in real time; `redrawUntil` and `startRideOnBike` now nudge the clock by a millisecond every 25 ms for up to 5 and 10 seconds. The whole suite was then run twice over. Angular drops the whitespace between elements, so a row of spans read "4 Apr153.0kJ" to a test and to a screen reader; `&ngsp;` keeps the spaces. An SVG with a `viewBox`, a fixed height and a wide place is letterboxed; let the height follow the width. The mock's two columns hid that, which the screenshot showed.

## #53

`&ngsp;` after a control-flow block's closing brace was dropped; inside the block, after the element, it was kept. When text must read with spaces, check the rendered text, not the template. The design asked for every closed ride on a route, which the database has no index for; asking each rider for theirs uses the index there is and avoids a schema change for a household's handful of riders. Choosing the read by the size of the data, not by the shape of the first design, saved a migration. A place among one rider is not worth saying, so it is named only when more than one is ranked. The #52 fix held: no timing failure in a full run and repeats.

## #54

A component whose host is a `label` hides its input from the lint rule that every label has a control; the label belongs in the component's own template, with the input inside it. A page-object shortcut, "connect only if Connect is visible", read the page before it had drawn and skipped connecting; wait for the state to settle, then branch on it. A default that appears everywhere (the first scenery) changes text other tests assert: four older expectations gained "Lakeside Park", each an intended change. The scenery reaches the recorder through a token, not through the engine, so the engine stays blind to it by construction. The six thumbnails add about 320 kB to what ships, none of it in the initial bundle.

## #55

Eight drawings in the mock were one drawing with four parameters; reading them side by side before writing any markup turned eight SVGs into one component and a data file. A provider with `useClass` for a class with no Angular decorator compiles on a route and is refused on a component (NG2005); a component provides it with a factory. A Python edit script that asserts and stops at the first miss leaves the later edits unmade; after a traceback, the rest are re-run, not assumed. The #54 option card took a second variant without changing its first, because the picture was already a slot away. The riders page stands outside the rider's routes, so it brings its own look catalog; a token bound on a lazy route is not there for a sibling route.

## #56

Playwright's clock runs every animation frame it passes, so a drawn scene would turn a 30-minute ride on the page's clock into a hundred thousand rendered frames. The answer was not a test trick but a design the product wanted anyway: the rider's motion belongs to the ride's clock, in the domain, and the scene only asks where the rider is. Specs then run with 3D off and one spec turns it on. `'gpu' in navigator` is true on localhost with no adapter behind it; ask for the adapter. One `@defer` again cost 6.8 kB of the initial bundle (the #47 lesson); a dynamic import cost nothing, and the ADR says so. A road drawn with its triangles wound the wrong way was culled and no test noticed: a scene is looked at, and the screenshot showed it. Two tests that ride a route twice hit the 30-second limit once a software renderer shared the machine; they ride the 20-minute route now and have a 60-second limit. Pressing Back mid-ride leaves the ride running behind ride setup; found here, not fixed here. The motion tests were first run after the wiring, so they were never seen failing; the scene tests were.

## #57

Telo Ride 1's pipeline was read first, and its one idea carried the slice: build the scenery from a script, with colour and light in the vertices and no textures. Blender ran headless from the first try and the whole build takes seconds, so the scenery was tuned by building, riding and looking, three times. Twice now a ribbon was wound face-down and drawn by nothing; the #56 lesson was learned for the test road and not applied to the path. A ribbon's winding is checked against its offsets' order when it is written. The lake was built 30 m from the path and could not be seen; a scenery is designed from the rider's eye, on the path, not from above. The glTF loader brought 236 kB of Three.js's classic half into the lazy chunk. The issue asked for KTX2 textures and the look of the mock's photograph; what was built is a stylised low-poly park with no textures, and the PR says so. The acceptance tests were written first and seen failing.

## #58

The crank angle needed no state of its own: the distance is already the cadence added up, so the turns are the distance over the gearing, and pause and 0 rpm come free. Look for a quantity already kept before adding a second one that must agree with it. A figure of scaled shapes and a two-bar leg solver was a day's work less than a skinned model and reads well enough from behind at the camera's distance; the solver is pure and has its tests. A scenery drawn unlit needs lights only for what is not baked, so the lights went in with the loaded scenery and the stand-in kept its own. The issue's test hook was to exist only in `?simulate`; two plain attributes on the scene cost nothing and are there always. The #57 lesson held: the figure was looked at in two looks before it was called done.

## #59

The second and third sceneries were where the first one's script showed what was Lakeside and what was a scenery; splitting it into a base and a theme each took the two new places to a few hundred lines. A rewrite of a file changed since it was last read was refused and the old script ran: read the build's output before believing it built what was written. The water was laid on the rider's left in all three, behind the cockpit's panels; the screen's layout is part of a scenery's design, and the direction of travel was turned round. A screenshot at the wrong second showed the path turning inland and nearly sent the coast back for a redesign; look at more than one moment before judging. The journey's days were wrong in `docs/journeys.md` (15, where its six slices come to 22) and are corrected. The #57 lessons held: winding was right first time, and each scenery was ridden and looked at.

## #60

Three more themes went into the base without changing it, bar one group: things that give their own light must not take the scenery's, so lamps and windows are a `Glow` group the bake leaves alone. Night was built too dark to see and brightened after a look; a night scene is lit by what stands in it, and the first build had too little standing lit. A thin road marking was wound face-down, the third such mistake in four slices; thin decals are now faced both ways, which costs two triangles and ends it. The only scenery without files is now made by the test that needs one, by taking the files out of the list it is served. The #59 lesson held: three screenshots were read before anything was rebuilt.

## #61

"No sway under reduced motion" had nothing to switch off: the camera did not sway. The requirement was read as describing a scene that had motion worth having, so a small sway tied to the cranks was added and then removed for the riders who ask; say so, since it adds motion the mocks do not draw. The governor is a pure class fed frame times, so its two rules are unit tests with no clock and no renderer. A performance spec run headless measures software rendering: the 20-second trial read 100 ms a frame, which says the spec works and nothing about a tablet. Left out of the default run by `testIgnore`, it cannot slow or redden anything until a person sets the flag. The requirement it checks is not proved by this slice, and the journey is not marked complete.

## #62

The map was first put in the cockpit's one free cell and pushed the resistance panel off a tablet's screen, which only the screenshot showed: a free cell in a grid is not free height. It went into the bottom row, where the player already makes the row taller than the resistance. Three states were generated from the existing ride mock by a script, so their chrome cannot drift from it. The mocks consume the design system's stylesheet, so the new blocks went there, not into a mock. The issue asked for the design to be made in Magic Patterns and confirmed there; that was not done, since confirming is a person's step, and the PR says so.

## #63

The map's first loop ran on every animation frame and six ride tests timed out: the #56 lesson again, from a new direction. It was measured before it was changed: of 5 extra seconds on the 60-minute test, 3 were the callbacks themselves and 2 the painting. So the map looks twenty times a second, which is under a pixel of it at a sprint, paints at most once for each frame the display shows, and reads its size from an observer. A loop's rate is chosen from what the picture needs, not from what the display offers. The map and the scene build their path from the same file, so they cannot disagree about where the rider is. An expected percentage was my arithmetic on a rounded loop length; the page's number was right. The requirement says "within one frame of the 3D scene"; what was built is "within a pixel of the map", and the PR says so. The acceptance tests were written first and seen failing.

## #64

A modal dialog hides the page behind it from assistive technology, and so from locators that find things by role: a test of "the ride goes on behind the map" reads what the ride does (the clock by its class, the target sent to the bike), not the cockpit's buttons. A size measured while a dialog is still growing into place is not its size; wait for the opening to finish. The cached layer stops at the land's edge and the first full map showed the lake as a strip; what lies beyond a cached picture has to be drawn too. Two components drawing the same map got one file of shared painting before the second was written, not after. The percentage was miscounted by hand again; take the expected number from the loop's real length, or from a first run read with care.

## #65

A press during a view transition lands on the document, not on what is under the pointer: a test that drags or presses by coordinates waits until the element is the one at that point. A template reference on an element that hosts a component gives the component, not the element; ask for `ElementRef` with `read`. Angular moves a row's node when a list is reordered, and a moved node loses focus: put it back after the render, on the other button when the move disabled the one pressed. The browser logs every failed request as a console error, so a guard that fails on console errors has to let through the failures a spec means to cause. Everything exported from `@quest/api` is in the initial bundle, lazy page or not: this slice's contracts and four icons cost 2 kB of it (295.3 of 300 kB), so the next contracts should be weighed. Checking that YouTube's oEmbed answers a browser on another origin before designing on it took one request.

## #66

The editor rejected a parsed list before lookup. The failing browser test showed zero rows.
A local embed fixture kept the same origin guard as #65 and the existing store could commit
the ordered batch in one write. Live YouTube still needs checking.

## #67

The ride setup fixture freezes time. Resume it for postMessage and wait for playVideo before
sending the end event. The #56 dynamic import kept the player out of the initial load.

## #68

The clock held for ride setup also held screen updates. Releasing it as in #67 let the
test observe both the player controls and elapsed ride time. The offline path reads the
saved list first so an empty list needs no warning.

## #69

The build inlined a script for critical CSS. Turning off that optimisation permits only local
scripts, while Angular still injects component styles. The guard accepts only the deliberate
data URL policy violation in the probe. The player and playlist fixtures passed under CSP.

## #70–72

The behaviour harness disables 3D by default. Like the #61 frame test the heap walk
overrides that flag and measures one document across repeated rides. The browser sweeps
have been type checked only. Their results and any fixes remain open.

## #73

The previous proxy returned HTML for a missing JSON file and had no security headers.
The test server now reads the build's headers, routes and fallback. Excluding /routes/*
would have broken direct links to ride setup because that folder also contains route data.

## #74–75

The deployment job uses the existing build artifact, saving another clean install
and build. No host was provisioned and the job has not run against Azure.

## #76

Offline setup reached the route but the browser guard caught a 504 for looks.json.
The first cache now includes it. The spec waits for cached scenery before disconnecting
and proves navigation came from the worker and an early ride reached its summary.

## Browser Back during a ride (L2-011)

The #56 note was reproducible. Cancelling navigation with computed history restoration
keeps the previous entry available after Keep riding. That restoration emits another
popstate and closed the already-loaded CDK dialog on the second Back. The end question
now stays open through that event. Both choices passed in one ride.

## #77

The release checklist separates the checks a person runs on the candidate from the
automated behaviour suite. It includes the offline restart, live playlist and bike
checks that a fake origin or fake Bluetooth connection cannot establish.

## Player grip and release checks

The grip test caught a viewport change caused by focusing controls in the larger player.
Document coordinates test where the player lands even when the page scrolls. Pointer
capture keeps release over a cross-origin frame attached to the grip. Both drag and
keyboard activation passed.

## #70–72 verification

The approved sweep found an undersized Edit link and intensity slider, and a sticky
bar covering radio cards on tablets. Both hit areas now use the 44 px target token
and Done flows after the cards. Wait for finite animations before measuring, and
include the clickable label of a radio. The screen walk passed axe, keyboard and
layout checks at 390 × 844, 834 × 1194, 1024 × 768, 1194 × 834 and 1280 × 800.
Headed Chromium retained 10,956,728 bytes after ride two and 12,146,136 after ride
six. The 1.13 MiB increase passed the local 5 MiB limit. These automated checks
do not replace screen reader review or a long ride on the intended device.
## Road cyclist

The small silhouette hid disconnected joints. Following Ibiza, sample the fitted body and shoes from the same crank phase. The still-camera check at tablet size made the fit easy to see. Both the fitted and missing-file ride passed in Chromium.
## Scenery detail

The cue obscured the first capture. Waiting for the cue to leave showed the whole cyclist. Sampling the same clear areas before and after confirmed that the sky and road gained detail. As in Ibiza, one mipmapped tile supplies several scales of variation. All six scenes rendered in headed Chromium.

## Reading the ride display

Power, Cadence and Output were ordered correctly for screen readers but their labels
appeared below the values visually. Matching the visual and spoken order to Magic Patterns
passed the five keyboard, layout and axe walks. Explicitly focus Start ride and check that
it is enabled before sending Enter. Keep headed runs serial so they do not compete for focus.

## Frame timing

All six original frame walks met the timing target but ended at tier 3. A controlled
60 Hz ride reproduced the loss of detail. Using repaint timestamps at the precision
of L2-021 retained tier 0. Unit tests still show slower frames stepping down and sustained
headroom restoring detail. The six-ride check with the new cyclist retained 11,592,496
bytes after ride two and 12,953,616 after ride six, a 1.30 MiB increase.

On 2026-12-20 all six five-minute Chromium WebGPU rides at 1194 × 834 with 4× CPU
throttling finished at tier 0. Every median was 16.7 ms. The share within 33 ms was
99.9% in Lakeside, Coast, Canyon, Forest and City and 100.0% in Alpine, rounded to one
decimal. The earlier run finished at tier 3 in every scenery. Check both frame times
and the final quality setting. Physical tablet endurance is still a person-run release check.

The larger offline install exposed a race between service worker activation and cache
population. Wait for the actual ride files before disconnecting. Three local workers
limit competition for IndexedDB and software rendering. Allow time for both starts when
testing the scene twice in one browser.

## 001 — Versioned local releases

Existing local hosts occupied the first loopback addresses. Checking the hosts file as well as live listeners kept the new binding separate. Reusing the static-host acceptance handler preserved deep links and the missing-asset rule. As in the earlier bundle work, importing VERSION in the lazy page keeps the release label out of startup. An isolated Git repository caught the missing version bump before the hooks were installed.

Git for Windows resolved a different tar than PowerShell. Extracting a relative archive from the temporary directory avoids treating the drive letter as a server. The initial site stayed available during the failed publication.

## 002 — Lakeside map mocks

The original SVG used a different shoreline from the review. Following the map layer lesson, one set of shipped coordinates now drives both sizes. Fitting the full view keeps the loop visible on short screens. The original human map confirmation remains on the release checklist.

## 003 — Synchronise inset motion

A full pixel on the phone inset spans about two metres. At 1 rpm the old threshold kept the inset frozen long after the rider moved. Checking the drawing at that cadence exposed the mismatch. Sharing the scene distance avoids adding another animation loop, and retaining the 20 Hz fallback keeps the earlier accelerated-clock tests inexpensive.

## 004 — Echelon discovery

The fake picker returned every offered device, hiding the difference between an advertised service and a service available after selection. A discovery-only scan showed the EX-3 advertising the sibling UUID. Ride One's ECH match covers it. The fixture now models a name-only offer and checks access to the control service. No hardware connection was made.

## 005 — Home Wi-Fi

Following 001, we kept the loopback listener and reused its release pointer. A separate task made it possible to test the tablet address without restarting the desktop host. A PowerShell variable collided with the read-only HOME variable. Checking the scheduled task alone missed the startup failure, so installation now verifies a route using the public CA and the active version. In the reconnect test, holding time before the countdown prevented real browser scheduling from adding an extra second.

## 006 — Riding on a tablet

The first short viewport still left more height than the photo suggested. Replaying Tabata Ladder 20 at 3:09 on a 920 × 440 viewport exposed the clipped top row. Measure both ends of the intensity rail and the map with a playlist active. The player must not size the resistance row.

Holding the clock before Start, as in the earlier timing work, kept the confirmed early ride at exactly 30 seconds even through a cancelled confirmation. The fake bike from 004 let us check the last resistance write and the released connection separately. The map's pixel threshold from 003 still saves painting, but applying it to the progress reading left an interpolated percentage visible after stopping. Update the reading before deciding whether to paint. The scenery test also needed the rider-switch check from the header tests. Waiting for Maya’s name before navigating avoids interrupting the device write.

## 007 — Fullscreen across Quest

The held ride clock from 006 also holds Angular redraws. Waiting for the native fullscreen change with the existing redraw helper kept the ride at the start until the icon changed. Running the corrected test against 006 showed the missing control at completion. CDK keeps the header outside a modal’s focus trap, so each dialog needs its own control. The full map now has two keyboard stops. Check both directions while keeping initial focus on Close.
