import { test, expect } from '../fixtures/test';
import { RideSetupPage } from '../pages/ride-setup.page';
import { RidePage } from '../pages/ride.page';

test.use({
  launchOptions: { args: [] },
  viewport: { width: 1194, height: 834 },
  reducedMotion: 'reduce',
});
for (const sceneryId of ['lakeside', 'alpine', 'coast', 'canyon', 'forest', 'city']) {
  test('rider view in ' + sceneryId, async ({ page, device, bluetooth }, info) => {
    await device.riders([{ name: 'Quinn', sceneryId, lookId: 'tall-muscular-red' }], 'Quinn');
    const setup = new RideSetupPage(page);
    await setup.openFor('pyramid-30');
    await bluetooth.offer();
    await setup.connectBike();
    await setup.startRide.click();
    const ride = new RidePage(page);
    await expect(ride.sceneCanvas).toBeVisible({ timeout: 20000 });
    await expect(ride.mapDrawn).toBeVisible();
    await page.screenshot({ path: info.outputPath(sceneryId + '.png') });
  });
}
