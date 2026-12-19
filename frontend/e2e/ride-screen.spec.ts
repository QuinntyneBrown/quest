import { test, expect } from './fixtures/test';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

test.beforeEach(async ({ page, device, bluetooth }) => {
  await page.clock.install();
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  await expect(new RidePage(page).clock).toHaveText('0:00');
});

test('@critical the ride screen shows the resistance, the target, the segment and what is next', async ({
  page,
  bluetooth,
}) => {
  // Given a ride in progress
  const ride = new RidePage(page);
  await bluetooth.d2(10);
  // When the rider looks at the ride screen
  // Then it shows the bike's resistance and the target resistance
  await expect(ride.targetResistance).toHaveText('10');
  await expect(ride.bikeResistance).toHaveText('10');
  // the kind of the current segment, as a word with its icon, and the time left in it
  await expect(ride.kind).toHaveText('Warm-up');
  await expect(ride.kindIcon).toHaveCount(1);
  await expect(ride.segmentLeft).toHaveText('5:00');
  // and the kind and target of the next one
  await expect(ride.next).toHaveText('Next: Work · 20 · 1:00');
  await expect(ride.clockLeft).toHaveText('30:00 left');
  await expect(ride.ble).toHaveText('Bike connected');

  // And it follows the ride into the next segment
  await ride.holdTime();
  await ride.pass(300);
  await expect(ride.clock).toHaveText('5:00');
  await expect(ride.clockLeft).toHaveText('25:00 left');
  await expect(ride.kind).toHaveText('Work');
  await expect(ride.targetResistance).toHaveText('20');
  await expect(ride.segmentLeft).toHaveText('1:00');
  await expect(ride.next).toHaveText('Next: Recovery · 12 · 1:00');
  // The bike has not yet reported the new level: its own number is shown, never the target
  await expect(ride.bikeResistance).toHaveText('10');
  await bluetooth.d2(20);
  await ride.redraw();
  await expect(ride.bikeResistance).toHaveText('20');
});

test('the ride screen reads the lap', async ({ page }) => {
  const ride = new RidePage(page);
  await expect(ride.lap).toHaveText('Lap 1 of 3 next');
  await ride.holdTime();
  await ride.pass(300);
  await expect(ride.lap).toHaveText('Lap 1 of 3');
  // Given a 3-lap route in its second lap
  await ride.pass(400);
  // Then it reads "Lap 2 of 3"
  await expect(ride.lap).toHaveText('Lap 2 of 3');
  await ride.pass(800);
  await expect(ride.lap).toHaveText('Cool-down');
  await expect(ride.next).toHaveText('Next: Ride complete');
});

test('the last 3 seconds of a segment count down', async ({ page }) => {
  const ride = new RidePage(page);
  await ride.holdTime();
  await ride.pass(296);
  await expect(ride.countingDown).toHaveCount(0);
  await ride.pass(1);
  await expect(ride.segmentLeft).toHaveText('0:03');
  await expect(ride.countingDown).toHaveCount(1);
  await ride.pass(3);
  await expect(ride.countingDown).toHaveCount(0);
});

test('the ride screen has no header, and a strip of the whole ride', async ({ page }) => {
  const ride = new RidePage(page);
  await expect(ride.appHeader).toHaveCount(0);
  await expect(ride.routeStrip).toHaveAccessibleName('Ride progress: 0:00 of 30:00');
  await ride.holdTime();
  await ride.pass(868);
  await expect(ride.routeStrip).toHaveAccessibleName('Ride progress: 14:28 of 30:00');
});

test('when the route is ridden to its end the screen says the ride is complete', async ({
  page,
}) => {
  const ride = new RidePage(page);
  await ride.holdTime();
  await ride.pass(1800);
  await expect(ride.rideComplete).toBeVisible();
  await expect(ride.clock).toHaveText('30:00');
});

test.describe('on a phone in portrait', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the cockpit fits without scrolling sideways', async ({ page }) => {
    const ride = new RidePage(page);
    await expect(ride.kind).toBeVisible();
    await expect(ride.targetResistance).toBeVisible();
    await expect(ride.lap).toBeVisible();
    expect(await ride.scrollsSideways()).toBe(false);
  });
});
