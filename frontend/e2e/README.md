# E2E

Playwright behaviour specs, the shared fixture (a fake `navigator.bluetooth`, no network beyond
localhost) and one page object per screen or dialog. Chromium only. See `AGENTS.md`, _E2E_.

Import `test` and `expect` from `./fixtures/test`. After navigation call `await bluetooth.offer()` or `await bluetooth.cancelPicker()` before each picker. Use `d1(rpm, seconds, revolutions)`, `d2(level)` and `writes()` on that fixture. After `disconnect()`, `reconnect()` makes the device reachable for the next GATT connection. Answer external resources with `page.route` and `route.fulfill`. The guard specs use Playwright expected failures to prove violations fail even when caught.
