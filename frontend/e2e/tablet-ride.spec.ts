import { test, expect } from './fixtures/test';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

test('L2-026 Tabata Ladder 20 with the browser bars visible', async ({
  page,
  device,
  bluetooth,
}) => {
  await page.clock.install();
  await page.setViewportSize({ width: 920, height: 440 });
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.openFor('tabata-ladder-20');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await ride.pass(51);
  await ride.redraw();
  await expect(ride.segmentLeft).toHaveText('3:09');
  for (const control of [
    ride.fullscreen,
    ...ride.panels,
    ride.raiseIntensity,
    ride.lowerIntensity,
  ]) {
    await expect(control).toBeInViewport({ ratio: 1, timeout: 2000 });
  }
});
