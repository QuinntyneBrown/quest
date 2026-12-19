import { test, expect } from './fixtures/test';
import { EndRideDialog } from './pages/end-ride.dialog';
import { PauseDialog } from './pages/pause.dialog';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

// Each test starts 11:52 into Pyramid 30: lap 2, 12 seconds into a 60-second work segment.
test.beforeEach(async ({ page, device, bluetooth }) => {
  await page.clock.install();
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await expect(ride.clock).toHaveText('0:00');
  await ride.passTo(712);
  await expect(ride.clock).toHaveText('11:52');
});

test('@critical a paused ride stops, sends the bike nothing, and resumes where it stopped', async ({
  page,
  bluetooth,
}) => {
  const ride = new RidePage(page);
  const paused = new PauseDialog(page);
  const before = await bluetooth.targets();
  // Given a ride in progress, when the rider pauses
  await ride.pause.click();
  await ride.freeTime();
  await expect(paused.dialog).toBeVisible();
  await expect(paused.resume).toBeFocused();
  await expect(paused.fact('Segment')).toHaveText('Work · 0:48');
  await expect(paused.fact('Lap')).toHaveText('2 of 3');
  await expect(paused.fact('Ride time')).toHaveText('11:52');
  // for 10 s, and more than the rest of the segment
  await ride.holdTime();
  await ride.pass(120);
  // Then the clock and the segment have stopped, and no set-resistance frame was written
  await expect(ride.clock).toHaveText('11:52');
  expect(await bluetooth.targets()).toEqual(before);
  // When they resume
  await paused.resume.click();
  await ride.redraw();
  await expect(paused.dialog).toBeHidden();
  // Then both continue from where they stopped
  await ride.pass(47);
  await expect(ride.clock).toHaveText('12:39');
  await expect(ride.segmentLeft).toHaveText('0:01');
  expect(await bluetooth.targets()).toEqual(before);
  await ride.pass(1);
  await expect(ride.kind).toHaveText('Recovery');
  expect(await bluetooth.targets()).toEqual([...before, 12]);
});

test('Space pauses the ride, and Space on Resume resumes it', async ({ page }) => {
  const ride = new RidePage(page);
  const paused = new PauseDialog(page);
  await ride.freeTime();
  await page.keyboard.press('Space');
  await expect(paused.dialog).toBeVisible();
  await expect(paused.resume).toBeFocused();
  await page.keyboard.press('Space');
  await expect(paused.dialog).toBeHidden();
  await expect(ride.pause).toBeVisible();
});

test('Escape closes the pause sheet and the ride goes on', async ({ page }) => {
  const ride = new RidePage(page);
  const paused = new PauseDialog(page);
  await ride.pause.click();
  await ride.freeTime();
  await expect(paused.dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(paused.dialog).toBeHidden();
  // Focus goes back to the button that opened the sheet
  await expect(ride.pause).toBeFocused();
  await ride.holdTime();
  await ride.passTo(720);
  await expect(ride.clock).toHaveText('12:00');
});

test('ending a ride asks first, then ends it early and releases the bike', async ({
  page,
  bluetooth,
}) => {
  const ride = new RidePage(page);
  const paused = new PauseDialog(page);
  const confirm = new EndRideDialog(page);
  // Given a ride in progress, when the rider ends it
  await ride.pause.click();
  await ride.freeTime();
  await paused.endRide.click();
  await expect(confirm.dialog).toBeVisible();
  await expect(confirm.dialog).toContainText("a ride ended early can't become your personal best");
  await expect(confirm.keepRiding).toBeFocused();
  // and confirms
  await confirm.endRide.click();
  // Then the ride is ended early, where it was
  await expect(ride.rideEndedEarly).toBeVisible();
  await expect(ride.clock).toHaveText('11:52');
  // And the bike is set to its lowest level, and nothing more is sent
  const after = await bluetooth.targets();
  expect(after.at(-1)).toBe(1);
  await ride.holdTime();
  await ride.pass(300);
  await expect(ride.clock).toHaveText('11:52');
  expect(await bluetooth.targets()).toEqual(after);
  await expect(ride.pause).toHaveCount(0);
});

test('Keep riding takes the rider back to the ride', async ({ page }) => {
  const ride = new RidePage(page);
  const paused = new PauseDialog(page);
  const confirm = new EndRideDialog(page);
  await ride.pause.click();
  await ride.freeTime();
  await paused.endRide.click();
  await confirm.keepRiding.click();
  await expect(confirm.dialog).toBeHidden();
  await expect(ride.rideEndedEarly).toHaveCount(0);
  await ride.holdTime();
  await ride.passTo(720);
  await expect(ride.clock).toHaveText('12:00');
});
