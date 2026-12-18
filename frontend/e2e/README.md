# E2E

Playwright behaviour specs, the shared fixture (a fake `navigator.bluetooth`, no network beyond
localhost) and one page object per screen or dialog. Chromium only. See `AGENTS.md`, _E2E_. `test.use({ webBluetooth: false })` makes the browser one without
Web Bluetooth. The test server answers an unknown path with
`index.html`, as the static host does, so a spec can open any route directly.

Import `test` and `expect` from `./fixtures/test`. Every page but the riders page waits for a rider: start a spec with `await device.quinn()`, or `await device.riders(riders, current)` to put riders on the device, each a name or a name with its own `lookId` and `sceneryId`. `await device.stored()` reads back what the device keeps. After navigation call `await bluetooth.offer(name)` or `await bluetooth.cancelPicker()` before each picker; `outOfRange()` makes the bike impossible to connect. The fake bike answers the `A3` range request with 1 to 32. `keepalives()` counts the `A0` frames written, and `held()` reports the listeners, the subscription and the GATT connection the app still holds. To count what a timer does, `page.clock.install()` first and hold time only around the count: a page with a paused clock cannot navigate or render. Use `d1(rpm, seconds, revolutions)`, `d2(level)` and `writes()` on that fixture. After `disconnect()`, `reconnect()` makes the device reachable for the next GATT connection. Answer external resources with `page.route` and `route.fulfill`. The guard specs use Playwright expected failures to prove violations fail even when caught.
