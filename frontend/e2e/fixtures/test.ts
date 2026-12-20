import { test as base, expect } from '@playwright/test';
import { Device } from './device';
import { FakeBluetooth } from './fake-bluetooth';
import { FakeYouTube } from './fake-youtube';
export { expect };
export const test = base.extend<{
  bluetooth: FakeBluetooth;
  device: Device;
  guard: void;
  /** YouTube, answered on the machine. A spec that uses it names the videos it has. */
  youtube: FakeYouTube;
  /** `false` for a browser without Web Bluetooth: `test.use({ webBluetooth: false })`. */
  webBluetooth: boolean;
}>({
  webBluetooth: [true, { option: true }],
  device: async ({ page }, use) => {
    await use(new Device(page));
  },
  bluetooth: async ({ page }, use) => {
    await use(new FakeBluetooth(page));
  },
  youtube: async ({ page }, use) => {
    const youtube = new FakeYouTube(page);
    await youtube.install();
    await use(youtube);
  },
  guard: [
    async ({ context, page, bluetooth, webBluetooth }, use) => {
      const violations: string[] = [];
      if (webBluetooth)
        await bluetooth.install((call) => {
          violations.push('Unexpected Bluetooth call: ' + call);
        });
      else await bluetooth.remove();
      context.on('weberror', (event) => violations.push(event.error().message));
      context.on('console', (msg) => {
        // The browser logs a request that failed; one to YouTube fails when a spec means it to.
        const from = msg.location().url;
        const youtube = /^https:\/\/(www\.youtube\.com|i\.ytimg\.com)\//.test(from);
        if (
          msg.text().includes('data:text/plain,blocked') &&
          msg.text().includes('Content Security Policy')
        )
          return;
        if (msg.type() === 'error' && !youtube) violations.push(msg.text());
      });
      await context.route('**/*', async (route) => {
        const url = new URL(route.request().url());
        if (url.hostname === 'localhost') return route.continue();
        violations.push('Unexpected request: ' + url.href);
        await route.abort();
      });
      await context.routeWebSocket(/.*/, (socket) => {
        if (new URL(socket.url()).hostname === 'localhost') socket.connectToServer();
        else {
          violations.push('Unexpected socket: ' + socket.url());
          void socket.close();
        }
      });
      await use();
      await page.close();
      expect(violations, 'Browser guard').toEqual([]);
    },
    { auto: true },
  ],
});
