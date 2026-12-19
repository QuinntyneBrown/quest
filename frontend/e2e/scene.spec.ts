import type { Page } from '@playwright/test';
import type { FakeBluetooth } from './fixtures/fake-bluetooth';
import { test, expect } from './fixtures/test';
import { EndRideDialog } from './pages/end-ride.dialog';
import { HomePage } from './pages/home.page';
import { PauseDialog } from './pages/pause.dialog';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';
import { RouteDetailsPage } from './pages/route-details.page';
import { SummaryPage } from './pages/summary.page';

// These specs draw in 3D, in real time: the page's clock is left alone, since a held clock
// would hold the frames too. The browser draws with its software renderer.
test.use({ launchOptions: { args: [] } });

/** The scripts fetched so far that hold the 3D library. */
const watch3dScripts = (page: Page) => {
  const found: string[] = [];
  page.on('response', async (response) => {
    if (!response.url().endsWith('.js')) return;
    const body = await response.text().catch(() => '');
    if (body.includes('WebGPURenderer')) found.push(response.url());
  });
  return found;
};
const startRide = async (bluetooth: FakeBluetooth, setup: RideSetupPage) => {
  await bluetooth.offer();
  // The bike may still be connected from the ride before.
  await expect(setup.startRide).toBeVisible();
  if (await setup.connect.isVisible()) await setup.connectBike();
  await setup.startRide.click();
};

test.beforeEach(async ({ device }) => {
  await device.quinn();
});

test('the 3D library is fetched only when the ride screen opens', async ({ page, bluetooth }) => {
  const scripts = watch3dScripts(page);
  // Given the app first loads, and the rider goes all the way to ride setup
  const home = new HomePage(page);
  await home.open();
  await home.route('Pyramid 30').click();
  await new RouteDetailsPage(page).rideThisRoute.click();
  const setup = new RideSetupPage(page);
  await expect(setup.heading).toBeVisible();
  await page.waitForLoadState('networkidle');
  // Then no Three.js has been requested
  expect(scripts).toEqual([]);
  // Until the ride screen opens, when the scene draws
  await startRide(bluetooth, setup);
  const ride = new RidePage(page);
  await expect(ride.sceneCanvas).toBeVisible({ timeout: 20_000 });
  expect(scripts.length).toBeGreaterThan(0);
});

test('the scene draws while the rider pedals, and stands still when they stop', async ({
  page,
  bluetooth,
}) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await startRide(bluetooth, setup);
  const ride = new RidePage(page);
  await expect(ride.sceneCanvas).toBeVisible({ timeout: 20_000 });
  // Pedalling: the rider moves and frames are drawn
  await bluetooth.d1(90);
  await expect.poll(() => ride.distance(), { timeout: 15_000 }).toBeGreaterThan(15);
  const frames = await ride.framesDrawn();
  await expect.poll(() => ride.framesDrawn()).toBeGreaterThan(frames);
  // Not pedalling: the rider stops
  await bluetooth.d1(0);
  await page.waitForTimeout(1500);
  const stopped = await ride.distance();
  await page.waitForTimeout(1500);
  expect(await ride.distance()).toBe(stopped);
});

test('leaving the ride takes the scene away, and it comes back for the next ride', async ({
  page,
  bluetooth,
}) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  const ride = new RidePage(page);
  for (let visit = 0; visit < 2; visit++) {
    await startRide(bluetooth, setup);
    await expect(ride.sceneCanvas).toBeVisible({ timeout: 20_000 });
    // Ending the ride leaves the ride screen for the summary, which destroys the scene
    await ride.pause.click();
    await new PauseDialog(page).endRide.click();
    await new EndRideDialog(page).endRide.click();
    const summary = new SummaryPage(page);
    await summary.arrived();
    await expect(page.locator('canvas')).toHaveCount(0);
    // And the next ride gets a scene of its own
    await summary.rideAgain.click();
    await expect(setup.heading).toBeVisible();
  }
});
