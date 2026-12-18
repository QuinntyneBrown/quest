import { test as base, expect } from '@playwright/test';
import { Device } from './device';
import { FakeBluetooth } from './fake-bluetooth';
export { expect };
export const test = base.extend<{
  bluetooth: FakeBluetooth;
  device: Device;
  guard: void;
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
        if (msg.type() === 'error') violations.push(msg.text());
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
