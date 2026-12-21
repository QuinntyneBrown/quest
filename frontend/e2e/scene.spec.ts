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
  // Like the lifecycle check, keep software rendering at phone resolution.
  // The scene only publishes its frame counter every 30 draws.
  await page.setViewportSize({ width: 390, height: 844 });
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
  // Two independent scene starts (up to 20 s each) and both full teardown journeys.
  // Keep the software renderer at phone resolution for this lifecycle check.
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 390, height: 844 });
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

test('a ride in Lakeside Park draws its scenery from the app’s own files', async ({
  page,
  bluetooth,
}) => {
  const fetched: { url: string; status: number }[] = [];
  page.on('response', (response) => {
    if (response.url().includes('/scenery/lakeside/'))
      fetched.push({ url: new URL(response.url()).pathname, status: response.status() });
  });
  // Given a ride in Lakeside Park, the scenery a rider who has not chosen gets
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await expect(setup.sceneryName).toHaveText('Lakeside Park');
  await startRide(bluetooth, setup);
  // When the ride screen shows, then the scene renders Lakeside, with no page error (the
  // fixture fails the spec on one, and on any request that leaves the app's own origin)
  const ride = new RidePage(page);
  await expect(ride.sceneDrawn).toHaveAttribute('data-scenery', 'lakeside', { timeout: 20_000 });
  await expect(ride.sceneCanvas).toBeVisible();
  // And its assets came from the app's own origin
  expect(fetched).toEqual(
    expect.arrayContaining([
      { url: '/scenery/lakeside/lakeside.glb', status: 200 },
      { url: '/scenery/lakeside/path.json', status: 200 },
    ]),
  );
  // And the rider moves through it
  await bluetooth.d1(90);
  await expect.poll(() => ride.distance(), { timeout: 15_000 }).toBeGreaterThan(10);
});

for (const scenery of [
  { id: 'alpine', name: 'Alpine Pass' },
  { id: 'coast', name: 'Coastal Cliffs' },
  { id: 'canyon', name: 'Desert Canyon' },
  { id: 'forest', name: 'Forest Trail' },
  { id: 'city', name: 'River City at Night' },
]) {
  test(`a ride in ${scenery.name} draws its scenery from the app’s own files`, async ({
    page,
    device,
    bluetooth,
  }) => {
    const fetched: string[] = [];
    page.on('response', (response) => {
      if (response.status() === 200 && response.url().includes(`/scenery/${scenery.id}/`))
        fetched.push(new URL(response.url()).pathname);
    });
    // Given the scenery chosen
    await device.riders([{ name: 'Quinn', sceneryId: scenery.id }], 'Quinn');
    const setup = new RideSetupPage(page);
    await setup.openFor('pyramid-30');
    await expect(setup.sceneryName).toHaveText(scenery.name);
    // When a ride starts, then the scene renders it, with no page error
    await startRide(bluetooth, setup);
    const ride = new RidePage(page);
    await expect(ride.sceneDrawn).toHaveAttribute('data-scenery', scenery.id, {
      timeout: 20_000,
    });
    await expect(ride.sceneCanvas).toBeVisible();
    expect(fetched).toEqual(
      expect.arrayContaining([
        `/scenery/${scenery.id}/${scenery.id}.glb`,
        `/scenery/${scenery.id}/path.json`,
      ]),
    );
    // And the rider rides its path, which climbs and falls
    await bluetooth.d1(110);
    await expect.poll(() => ride.distance(), { timeout: 15_000 }).toBeGreaterThan(10);
  });
}

test('a scenery with no 3D files yet is ridden through the stand-in scenery', async ({
  page,
  device,
  bluetooth,
}) => {
  // Every scenery shipped has its files now, so this one is listed without them, as a scenery
  // is while it is being built.
  await page.route('**/scenery/index.json', async (handler) => {
    const index = (await (await handler.fetch()).json()) as {
      sceneries: { id: string; assets?: string }[];
    };
    for (const scenery of index.sceneries) if (scenery.id === 'canyon') delete scenery.assets;
    await handler.fulfill({ json: index });
  });
  await device.riders([{ name: 'Quinn', sceneryId: 'canyon' }], 'Quinn');
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await expect(setup.sceneryName).toHaveText('Desert Canyon');
  await startRide(bluetooth, setup);
  const ride = new RidePage(page);
  await expect(ride.sceneDrawn).toHaveAttribute('data-scenery', 'test', { timeout: 20_000 });
});

test('the scene’s rider is drawn with the look the rider chose', async ({
  page,
  device,
  bluetooth,
}) => {
  // Given the rider chose "Tall, slim, blue helmet, lime kit"
  await device.riders([{ name: 'Quinn', lookId: 'tall-slim-blue' }], 'Quinn');
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await expect(setup.lookName).toHaveText('Tall, slim, blue helmet, lime kit');
  // When the ride starts
  await startRide(bluetooth, setup);
  // Then the scene's rider uses that look
  const ride = new RidePage(page);
  await expect(ride.sceneRider).toHaveAttribute('data-rider', 'tall-slim-blue', {
    timeout: 20_000,
  });
  // And its pedals turn at the reported cadence: about 1.5 turns a second at 90 rpm
  await bluetooth.d1(90);
  await expect.poll(() => ride.crankTurns(), { timeout: 15_000 }).toBeGreaterThan(6);
  await bluetooth.d1(0);
  await page.waitForTimeout(1500);
  const stopped = await ride.crankTurns();
  await page.waitForTimeout(1500);
  expect(await ride.crankTurns()).toBe(stopped);
});

test('the camera sways with the pedalling, and not for a rider who asked for less motion', async ({
  page,
  bluetooth,
}) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await startRide(bluetooth, setup);
  const ride = new RidePage(page);
  // A rider with no such preference: the camera sways a little as they pedal
  await expect(ride.scene3d).toHaveAttribute('data-sway', 'on', { timeout: 20_000 });
  // The scene draws at its best quality until it has reason not to
  await expect(ride.scene3d).toHaveAttribute('data-quality', /^[0-3]$/);
  // Given reduced motion, even asked for in the middle of a ride
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Then the camera has no sway
  await expect(ride.scene3d).toHaveAttribute('data-sway', 'off');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(ride.scene3d).toHaveAttribute('data-sway', 'on');
});

// L2-019 AC4. Both the normal and missing-model cases must still produce a rider.
for (const missing of [false, true]) {
  test(
    'the cyclist pedals with ' + (missing ? 'a missing body file' : 'the fitted body'),
    async ({ page, bluetooth }) => {
      if (missing)
        await page.route('**/riders/rider.glb', (r) =>
          r.fulfill({ contentType: 'application/octet-stream', body: 'broken' }),
        );
      const setup = new RideSetupPage(page);
      await setup.openFor('pyramid-30');
      await startRide(bluetooth, setup);
      const ride = new RidePage(page);
      await expect(ride.sceneCanvas).toBeVisible({ timeout: 20000 });
      await expect(ride.sceneRider).toHaveAttribute('data-figure', missing ? 'simple' : 'fitted');
      await bluetooth.d1(90);
      await expect.poll(() => ride.crankTurns()).toBeGreaterThan(1);
    },
  );
}

// L2-033 AC2
test('the inset moves with the scene before a full map pixel of travel', async ({
  page,
  bluetooth,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await startRide(bluetooth, setup);
  const ride = new RidePage(page);
  await expect(ride.sceneCanvas).toBeVisible({ timeout: 20_000 });
  await expect(ride.mapDrawn).toBeVisible();
  const initial = await ride.mapPicture();
  // At 1 rpm the rider moves 0.1 m/s. A 64 px inset covers 130 m.
  await bluetooth.d1(1);
  await expect.poll(async () => (await ride.mapPicture()) !== initial).toBe(true);
});
