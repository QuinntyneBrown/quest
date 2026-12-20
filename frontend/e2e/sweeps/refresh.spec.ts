import { test, expect } from '../fixtures/test';
import { RideSetupPage } from '../pages/ride-setup.page';
import { RidePage } from '../pages/ride.page';

test.use({ launchOptions: { args: [] }, viewport: { width: 390, height: 844 } });
test('a steady 60 Hz ride retains full detail', async ({ page, bluetooth, device }) => {
  test.setTimeout(90000);
  await device.quinn();
  // Give every callback in a repaint the same clock, quantised as in Chromium.
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window);
    let previous = -1,
      tick = 0;
    const now = () => Math.round((tick * 10000) / 60) / 10;
    performance.now = now;
    window.requestAnimationFrame = (callback) =>
      request((timestamp) => {
        if (timestamp !== previous) {
          previous = timestamp;
          tick++;
        }
        callback(now());
      });
  });
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.connectBike();
  await setup.startRide.click();
  const ride = new RidePage(page);
  await expect(ride.sceneCanvas).toBeVisible({ timeout: 20000 });
  await expect.poll(() => ride.framesDrawn(), { timeout: 60000 }).toBeGreaterThanOrEqual(150);
  await expect(ride.scene3d).toHaveAttribute('data-quality', '0');
});
