import { test, expect } from './fixtures/test';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

/** The cockpit's panels the map must never cover. */
const PANELS = ['.segment-panel', '.race', '.thermo', '.resistance', '.live-stats', '.ride-clock'];

test.beforeEach(async ({ page, device }) => {
  await page.clock.install();
  await device.quinn();
});

test('@critical the ride screen has a small map with the loop, the part ridden and the rider', async ({
  page,
  bluetooth,
}) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  // Given a ride in Lakeside Park
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await ride.redrawUntil(() => ride.mapDrawn.isVisible());
  // Then a small map shows: a button named "Open the map", its drawing hidden from a screen
  // reader
  await expect(ride.map).toBeVisible();
  await expect(ride.mapDrawing).toHaveAttribute('aria-hidden', 'true');
  expect(await ride.mapLap()).toBe(0);
  expect(await ride.mapRidden()).toBe(0);
  // When the rider moves along the scenery, at 90 rpm, 9 m a second round a 973 m loop
  await bluetooth.d1(90);
  await ride.pass(30);
  await ride.redraw();
  // Then the ridden part and the marker have moved with them, and the map is drawn
  expect(await ride.mapRidden()).toBe(28);
  expect(await ride.mapIsPainted()).toBe(true);
  // And it covers none of the cockpit's panels
  for (const panel of PANELS) expect(await ride.mapCovers(panel), panel).toBe(false);
  // And it was drawn from files that ship with the scenery: no map tile was fetched
  const mapFiles = requests.filter((url) => url.includes('/scenery/lakeside/'));
  expect(mapFiles.map((url) => new URL(url).pathname).sort()).toEqual([
    '/scenery/lakeside/map.json',
    '/scenery/lakeside/path.json',
  ]);
  expect(requests.every((url) => new URL(url).hostname === 'localhost')).toBe(true);
});

test('the ridden part starts again when the scenery loops', async ({ page, bluetooth }) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await ride.redrawUntil(() => ride.mapDrawn.isVisible());
  await bluetooth.d1(90);
  // Nearly once round: 900 m of a loop a little under 973 m
  await ride.pass(100);
  await ride.redraw();
  expect(await ride.mapLap()).toBe(0);
  expect(await ride.mapRidden()).toBe(93);
  // Given the scenery loops, then the ridden part starts again
  await ride.pass(20);
  await ride.redraw();
  expect(await ride.mapLap()).toBe(1);
  expect(await ride.mapRidden()).toBe(11);
  // And it stands still when the rider does
  await bluetooth.d1(0);
  await ride.pass(30);
  await ride.redraw();
  expect(await ride.mapRidden()).toBe(11);
});

test('the map goes when the ride is over', async ({ page, bluetooth }) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await ride.redrawUntil(() => ride.mapDrawn.isVisible());
  await ride.pass(1800);
  await ride.redraw();
  await expect(ride.rideComplete).toBeVisible();
  await expect(ride.map).toHaveCount(0);
});

test.describe('on a phone in portrait', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the map is still a target of at least 44 by 44 px, clear of the panels', async ({
    page,
    bluetooth,
  }) => {
    const setup = new RideSetupPage(page);
    await setup.openFor('pyramid-30');
    await bluetooth.offer();
    await setup.startRideOnBike();
    const ride = new RidePage(page);
    await ride.redrawUntil(() => ride.mapDrawn.isVisible());
    const size = await ride.mapSize();
    expect(size.width).toBeGreaterThanOrEqual(44);
    expect(size.height).toBeGreaterThanOrEqual(44);
    for (const panel of PANELS) expect(await ride.mapCovers(panel), panel).toBe(false);
    expect(await ride.scrollsSideways()).toBe(false);
  });
});
