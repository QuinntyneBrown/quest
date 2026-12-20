import { test, expect } from './fixtures/test';
import { RideSetupPage } from './pages/ride-setup.page';
import { RidePage } from './pages/ride.page';
import { PauseDialog } from './pages/pause.dialog';
import { EndRideDialog } from './pages/end-ride.dialog';
import { SummaryPage } from './pages/summary.page';
test.use({ serviceWorkers: 'allow' });
// L2-035. First visit only to the app shell, then a new navigation without a network.
test('@critical reopen Quest offline and save a ride on an unvisited route', async ({
  page,
  context,
  device,
  bluetooth,
}) => {
  await device.quinn();
  await expect
    .poll(() =>
      page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.active),
    )
    .toBe(true);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(() =>
      page.evaluate(
        async () =>
          !!(await caches.match('/scenery/lakeside/path.json')) &&
          !!(await caches.match('/looks.json')),
      ),
    )
    .toBe(true);
  await context.setOffline(true);
  const setup = new RideSetupPage(page);
  const response = await setup.openFor('pyramid-30');
  expect(response?.fromServiceWorker()).toBe(true);
  await bluetooth.offer();
  await setup.connectBike();
  await setup.startRide.click();
  const ride = new RidePage(page);
  await expect(ride.mapDrawn).toBeVisible();
  await ride.pause.click();
  await new PauseDialog(page).endRide.click();
  await new EndRideDialog(page).endRide.click();
  await new SummaryPage(page).arrived();
});
