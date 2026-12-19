import { test, expect } from './fixtures/test';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

/** A 60-minute route: 5 minutes of warm-up, five 10-minute laps, 5 minutes of cool-down. */
const HOUR = {
  id: 'hour-60',
  name: 'Hour 60',
  description: 'An hour, for the tests.',
  laps: 5,
  segments: [
    { kind: 'warm-up', seconds: 300, targetResistance: 10 },
    { kind: 'work', seconds: 300, targetResistance: 20 },
    { kind: 'recovery', seconds: 300, targetResistance: 12 },
    { kind: 'cool-down', seconds: 300, targetResistance: 8 },
  ],
};

test.beforeEach(async ({ page, device }) => {
  await page.clock.install();
  await device.quinn();
});

test('@critical the rider moves through the scenery for a whole 60-minute ride', async ({
  page,
  bluetooth,
}) => {
  // Given a 60-minute route
  const setup = new RideSetupPage(page);
  await setup.shipRoute(HOUR);
  await setup.openFor('hour-60');
  await bluetooth.offer();
  await setup.startRideOnBike();
  await bluetooth.d1(90);
  const ride = new RidePage(page);
  expect(await ride.distance()).toBe(0);
  // When the ride runs to its end, looked at along the way
  const seen: number[] = [];
  for (let quarter = 0; quarter < 4; quarter++) {
    await ride.pass(900);
    await ride.redraw();
    seen.push(await ride.distance());
  }
  await expect(ride.rideComplete).toBeVisible();
  // Then the rider has moved the whole ride, never stopping at an end of the path: at 90 rpm
  // and 6 m a turn of the cranks that is 9 m/s, 32.4 km in the hour, many times round the loop
  expect(seen).toEqual([8100, 16200, 24300, 32400]);
});

test('pedalling faster moves the rider faster, and not pedalling stops them', async ({
  page,
  bluetooth,
}) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  // At 60 rpm the rider moves 6 m each second
  await bluetooth.d1(60);
  await ride.pass(10);
  await ride.redraw();
  expect(await ride.distance()).toBe(60);
  // Pedalling faster, they move faster
  await bluetooth.d1(120);
  await ride.pass(10);
  await ride.redraw();
  expect(await ride.distance()).toBe(180);
  // When they stop pedalling, the rider stops moving
  await bluetooth.d1(0);
  await ride.pass(30);
  await ride.redraw();
  expect(await ride.distance()).toBe(180);
  // And a paused ride does not move, whatever the cranks do
  await bluetooth.d1(90);
  await ride.pass(1);
  await ride.pause.click();
  await ride.pass(60);
  await ride.redraw();
  expect(await ride.distance()).toBe(189);
});

test('the rider’s cranks turn at the cadence the bike reports', async ({ page, bluetooth }) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  expect(await ride.crankTurns()).toBe(0);
  // At 90 rpm the cranks turn one and a half times a second
  await bluetooth.d1(90);
  await ride.pass(10);
  await ride.redraw();
  expect(await ride.crankTurns()).toBe(15);
  // At 60 rpm, once a second
  await bluetooth.d1(60);
  await ride.pass(4);
  await ride.redraw();
  expect(await ride.crankTurns()).toBe(19);
  // And they stand still when the rider does
  await bluetooth.d1(0);
  await ride.pass(20);
  await ride.redraw();
  expect(await ride.crankTurns()).toBe(19);
});
