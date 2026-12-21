import { test, expect } from './fixtures/test';
import { EndRideDialog } from './pages/end-ride.dialog';
import { ReconnectDialog } from './pages/reconnect.dialog';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

// Each test starts 1:40 into Pyramid 30, in the warm-up, with the target resistance at 10.
test.beforeEach(async ({ page, device, bluetooth }) => {
  await page.clock.install();
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await ride.pass(100);
  await expect(ride.clock).toHaveText('1:40');
});

test('@critical a dropped bike pauses the ride and is looked for without the picker', async ({
  page,
  bluetooth,
}) => {
  const ride = new RidePage(page);
  const reconnect = new ReconnectDialog(page);
  // Given a ride in progress, when the bike disconnects
  await bluetooth.disconnect();
  await ride.redrawUntil(() => reconnect.heading.isVisible());
  // Then ble shows reconnecting
  await expect(reconnect.heading).toHaveText('Bike disconnected. Reconnecting…');
  await expect(reconnect.dialog).toContainText('Your ride is paused at 1:40.');
  await expect(reconnect.dialog).toContainText('Quest is looking for Echelon by itself');
  await expect(ride.ble).toHaveText('Reconnecting to the bike');
  await expect(reconnect.timeLeft).toHaveAccessibleName('60 seconds left to reconnect');
  // and the clock stops
  await ride.pass(30);
  await ride.redraw();
  await expect(ride.clock).toHaveText('1:40');
  await expect(reconnect.timeLeft).toHaveAccessibleName('30 seconds left to reconnect');
  // and the picker does not open: the guard fixture would fail the spec if it had
});

test('a bike that comes back is sent the target again and the ride resumes where it paused', async ({
  page,
  bluetooth,
}) => {
  const ride = new RidePage(page);
  const reconnect = new ReconnectDialog(page);
  await bluetooth.disconnect();
  await ride.pass(10);
  const before = await bluetooth.targets();
  // Given reconnecting, when the bike returns within 60 s
  await bluetooth.reconnect();
  await ride.passUntil(() => reconnect.resumeIn.isVisible());
  // Then the target resistance is written again
  await expect(reconnect.heading).toHaveText('Bike reconnected');
  await expect(reconnect.dialog).toContainText('Target resistance 10 is sent again.');
  await expect(reconnect.dialog).toContainText('Your ride resumes from 1:40');
  expect(await bluetooth.targets()).toEqual([...before, 10]);
  // And the clock resumes from where it paused
  await ride.passUntil(async () => !(await reconnect.dialog.isVisible()), 6);
  await expect(reconnect.dialog).toBeHidden();
  await expect(ride.clock).toHaveText('1:40');
  await expect(ride.notice).toHaveText('Bike reconnected. Target resistance 10 sent again.');
  await ride.pass(5);
  await ride.redraw();
  await expect(ride.clock).toHaveText('1:45');
  await expect(ride.ble).toHaveText('Bike connected');
});

test('after 60 seconds without the bike the rider can try again or end the ride', async ({
  page,
  bluetooth,
}) => {
  const ride = new RidePage(page);
  const reconnect = new ReconnectDialog(page);
  await bluetooth.disconnect();
  // Given reconnecting, when 60 s pass
  await ride.pass(61);
  await ride.redrawUntil(() => reconnect.tryAgain.isVisible());
  // Then the dialog offers Try again and End ride
  await expect(reconnect.heading).toHaveText("Couldn't reconnect to the bike.");
  await expect(reconnect.tryAgain).toBeVisible();
  await expect(reconnect.endRide).toBeVisible();
  await expect(ride.clock).toHaveText('1:40');
  // And End ride ends the ride where it paused
  await ride.freeTime();
  await reconnect.endRide.click();
  await new EndRideDialog(page).endRide.click();
  await expect(ride.rideEndedEarly).toBeVisible();
  await expect(ride.clock).toHaveText('1:40');
});

test('Try again reaches the bike through the picker and the ride resumes', async ({
  page,
  bluetooth,
}) => {
  const ride = new RidePage(page);
  const reconnect = new ReconnectDialog(page);
  await bluetooth.disconnect();
  await ride.pass(61);
  await ride.redrawUntil(() => reconnect.tryAgain.isVisible());
  await expect(reconnect.tryAgain).toBeVisible();
  await bluetooth.reconnect();
  await bluetooth.offer();
  await ride.freeTime();
  await reconnect.tryAgain.click();
  // Hold time during the countdown so browser scheduling cannot add a ride second.
  await ride.holdTime();
  await ride.passUntil(() => reconnect.resumeIn.isVisible());
  await ride.passUntil(async () => !(await reconnect.dialog.isVisible()), 6);
  await expect(reconnect.dialog).toBeHidden({ timeout: 15_000 });
  await expect(ride.ble).toHaveText('Bike connected');
  await expect(ride.clock).toHaveText('1:40');
  await ride.pass(10);
  await ride.redraw();
  await expect(ride.clock).toHaveText('1:50');
});

test('Keep riding, while the bike is away, goes on looking for it', async ({ page, bluetooth }) => {
  const ride = new RidePage(page);
  const reconnect = new ReconnectDialog(page);
  await bluetooth.disconnect();
  await ride.redrawUntil(() => reconnect.heading.isVisible());
  await ride.freeTime();
  await reconnect.endRide.click();
  await new EndRideDialog(page).keepRiding.click();
  await expect(reconnect.heading).toHaveText('Bike disconnected. Reconnecting…');
  await expect(ride.rideEndedEarly).toHaveCount(0);
});
