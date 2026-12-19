import { test, expect } from './fixtures/test';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

test.beforeEach(async ({ page, device }) => {
  await page.clock.install();
  await device.quinn();
});

test('@critical each segment start sets the bike to that segment’s target resistance', async ({
  page,
  bluetooth,
  baseURL,
}) => {
  // Given a ride in progress on Pyramid 30: a 5-minute warm-up at 10, then work at 20
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await expect(ride.heading).toHaveText('Riding Pyramid 30');
  await expect(page).toHaveURL(baseURL + '/routes/pyramid-30/ride/riding');
  await expect(ride.clock).toHaveText('0:00');
  expect(await bluetooth.targets()).toEqual([10]);
  await ride.holdTime();
  await ride.pass(299);
  expect(await bluetooth.targets()).toEqual([10]);
  // When the second segment starts
  await ride.pass(1);
  // Then a set-resistance frame for its target is written, within that second
  await expect(ride.clock).toHaveText('5:00');
  expect(await bluetooth.targets()).toEqual([10, 20]);
  await ride.pass(60);
  expect(await bluetooth.targets()).toEqual([10, 20, 12]);
});

test('a target above the range the bike reports is written as the top of that range', async ({
  page,
  bluetooth,
}) => {
  // Given a bike reporting 1 to 16, and a route whose first work segment asks for 20
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await bluetooth.reportsRange(1, 16);
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await expect(ride.clock).toHaveText('0:00');
  await ride.holdTime();
  // When the segment starts
  await ride.pass(300);
  // Then 16 is written
  expect(await bluetooth.targets()).toEqual([10, 16]);
});

test('when the ride ends the bike is set to its lowest level, and nothing more is sent', async ({
  page,
  bluetooth,
}) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await expect(ride.clock).toHaveText('0:00');
  await ride.holdTime();
  // Given the last segment finishes
  await ride.pass(1799);
  const before = await bluetooth.targets();
  expect(before).toHaveLength(20);
  expect(before.at(-1)).toBe(8);
  // When the ride ends
  await ride.pass(1);
  // Then the bike is set to its lowest level
  await expect(ride.clock).toHaveText('30:00');
  expect(await bluetooth.targets()).toEqual([...before, 1]);
  // And no further set-resistance frame is written
  await ride.pass(120);
  expect(await bluetooth.targets()).toEqual([...before, 1]);
});

test('opening the ride without starting one leads back to ride setup', async ({ page }) => {
  await page.goto('/routes/pyramid-30/ride/riding');
  await expect(new RideSetupPage(page).heading).toBeVisible();
});
