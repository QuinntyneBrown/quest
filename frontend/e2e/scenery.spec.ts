import type { Page } from '@playwright/test';
import type { FakeBluetooth } from './fixtures/fake-bluetooth';
import { test, expect } from './fixtures/test';
import { AppHeader } from './pages/app-header';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';
import { RidersPage } from './pages/riders.page';
import { SceneryPage } from './pages/scenery.page';
import { SummaryPage } from './pages/summary.page';

test.beforeEach(async ({ device }) => {
  await device.riders(['Quinn', 'Maya'], 'Quinn');
});

/** Rides the whole of the route ride setup is open on, and returns to its summary. */
const rideToTheEnd = async (page: Page, bluetooth: FakeBluetooth, setup: RideSetupPage) => {
  await bluetooth.offer();
  await setup.startRideOnBike();
  await bluetooth.d1(86);
  await bluetooth.d2(12);
  const ride = new RidePage(page);
  const scenery = await ride.scene.getAttribute('data-scenery');
  await ride.pass(1200);
  await ride.redraw();
  await ride.freeTime();
  const summary = new SummaryPage(page);
  await summary.arrived();
  await summary.heading.waitFor();
  return scenery;
};

test('@critical the scenery the rider chooses is used by ride setup and the next ride', async ({
  page,
  device,
  bluetooth,
}) => {
  await page.clock.install();
  // Given any route
  const setup = new RideSetupPage(page);
  await setup.openFor('tabata-ladder-20');
  await setup.changeScenery.click();
  const scenery = new SceneryPage(page);
  await expect(scenery.heading).toBeVisible();
  await expect(scenery.names).toHaveText([
    'Lakeside Park',
    'Alpine Pass',
    'Coastal Cliffs',
    'Desert Canyon',
    'Forest Trail',
    'River City at Night',
  ]);
  await expect(scenery.lede).toHaveText(
    'Scenery doesn’t change your workout. Tabata Ladder 20 is 20 min and 3 laps wherever you ride it.',
  );
  // When the rider chooses Alpine Pass
  await scenery.card('Alpine Pass').click();
  await expect(scenery.option('Alpine Pass')).toBeChecked();
  await expect(scenery.status).toHaveText('Alpine Pass chosen. Remembered for your next ride.');
  await scenery.done.click();
  // Then ride setup uses it
  await expect(setup.sceneryName).toHaveText('Alpine Pass');
  await expect(setup.sceneryPicture).toHaveAttribute('alt', /^Alpine Pass: /);
  await bluetooth.offer();
  await setup.connectBike();
  await expect(setup.startNote).toHaveText('Tabata Ladder 20 · Alpine Pass · 20 min');
  // And so does the next ride, and its record
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await expect(ride.scene).toHaveAttribute('data-scenery', 'alpine');
  await ride.pass(5);
  await ride.freeTime();
  await expect.poll(async () => (await device.rides())[0]?.sceneryId).toBe('alpine');
  expect((await device.stored()).riders[0].sceneryId).toBe('alpine');
});

test('the same route in two sceneries has the same targets, length and laps', async ({
  page,
  device,
  bluetooth,
}) => {
  // Two whole rides: more than the usual limit allows on a busy machine.
  test.setTimeout(60_000);
  await page.clock.install();
  const setup = new RideSetupPage(page);
  const scenery = new SceneryPage(page);
  // Given the route ridden in the first scenery
  await setup.openFor('tabata-ladder-20');
  const first = await rideToTheEnd(page, bluetooth, setup);
  const firstTargets = await bluetooth.targets();
  // And ridden again in another
  await new SummaryPage(page).rideAgain.click();
  await setup.changeScenery.click();
  await scenery.card('River City at Night').click();
  await expect(scenery.status).toContainText('River City at Night chosen');
  await scenery.done.click();
  await expect(setup.sceneryName).toHaveText('River City at Night');
  const second = await rideToTheEnd(page, bluetooth, setup);
  const bothTargets = await bluetooth.targets();
  // Then the two rides were in different sceneries
  expect(first).toBe('lakeside');
  expect(second).toBe('city');
  // And the target resistance sent, the length and the laps are the same
  expect(firstTargets.length).toBeGreaterThan(10);
  expect(bothTargets.slice(firstTargets.length)).toEqual(firstTargets);
  const [one, two] = await device.rides();
  expect(one.sceneryId).toBe('lakeside');
  expect(two.sceneryId).toBe('city');
  expect(two.summary?.duration).toBe(one.summary?.duration);
  expect(two.summary?.lapsFinished).toBe(one.summary?.lapsFinished);
  expect(two.samples).toBe(one.samples);
  expect(one.summary?.duration).toBe(1200);
});

test('with no choice the first scenery is used; after a choice, that one, for that rider', async ({
  page,
  device,
}) => {
  // Given no choice yet
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  // Then the first scenery is used
  await expect(setup.sceneryName).toHaveText('Lakeside Park');
  const scenery = new SceneryPage(page);
  await setup.changeScenery.click();
  await expect(scenery.option('Lakeside Park')).toBeChecked();
  // After a choice, by keyboard, that one is used, on any route and after a reload
  await scenery.option('Lakeside Park').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(scenery.option('Coastal Cliffs')).toBeChecked();
  await expect(scenery.status).toHaveText('Coastal Cliffs chosen. Remembered for your next ride.');
  await scenery.backToSetup.click();
  await expect(setup.sceneryName).toHaveText('Coastal Cliffs');
  await setup.openFor('long-climb-45');
  await expect(setup.sceneryName).toHaveText('Coastal Cliffs');
  // And another rider still has their own: the first
  const riders = new RidersPage(page);
  await riders.open();
  await riders.rider('Maya').click();
  // A hard navigation before the choice is persisted can keep the previous rider.
  await expect(new AppHeader(page).riderSwitch('Maya')).toBeVisible();
  await setup.openFor('pyramid-30');
  await expect(setup.sceneryName).toHaveText('Lakeside Park');
  expect((await device.stored()).riders.map((rider) => rider.sceneryId)).toEqual(['coast', null]);
});

test('a scenery list that cannot be read says so, and can be tried again', async ({ page }) => {
  const scenery = new SceneryPage(page);
  await scenery.failSceneries();
  await scenery.open();
  await expect(scenery.couldNotLoad).toBeVisible();
  await expect(scenery.names).toHaveCount(0);
  // Trying again once the list can be read shows it
  await scenery.restoreSceneries();
  await scenery.tryAgain.click();
  await expect(scenery.names).toHaveCount(6);
});
