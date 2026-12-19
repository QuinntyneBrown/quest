import type { Page } from '@playwright/test';
import type { Device } from './fixtures/device';
import type { FakeBluetooth } from './fixtures/fake-bluetooth';
import { test, expect } from './fixtures/test';
import { EndRideDialog } from './pages/end-ride.dialog';
import { HistoryPage } from './pages/history.page';
import { NotFoundPage } from './pages/not-found.page';
import { PauseDialog } from './pages/pause.dialog';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';
import { SummaryPage } from './pages/summary.page';

/** Wednesday 14 May 2025, 07:10 where the browser is. */
const NOW = new Date(2025, 4, 14, 7, 10);
const MAY_3 = new Date(2025, 4, 3, 8, 2).getTime();

/**
 * Starts a ride on Pyramid 30 at cadence 86 and resistance 12: 183.4 W, so a whole ride comes to
 * 330.1 kJ of output and 132.0 kJ of work energy over its 720 work seconds.
 */
const startRide = async (page: Page, bluetooth: FakeBluetooth) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  await bluetooth.d1(86);
  await bluetooth.d2(12);
  return new RidePage(page);
};
/** Rides to the end of the route and on to the summary. */
const finish = async (page: Page, ride: RidePage) => {
  await ride.pass(1800);
  await ride.redraw();
  await ride.freeTime();
  const summary = new SummaryPage(page);
  await summary.arrived();
  return summary;
};
const prepare = async (page: Page, device: Device) => {
  await page.clock.install({ time: NOW });
  await device.riders(['Quinn', 'Maya'], 'Quinn');
};

test('@critical a finished ride that beats the best says it is a new personal best', async ({
  page,
  device,
  bluetooth,
}) => {
  await prepare(page, device);
  // Given a best of 108.0 kJ, set at intensity 5
  await device.addSteadyRide({ rider: 1, routeId: 'pyramid-30', watts: 150, startedAt: MAY_3 });
  // And a ride at intensity 8 that beats it
  const ride = await startRide(page, bluetooth);
  await ride.pass(10);
  for (let press = 0; press < 3; press++) await ride.raiseIntensity.click();
  await ride.pass(1790);
  await ride.redraw();
  await expect(ride.rideComplete).toBeVisible();
  await ride.freeTime();
  // When the summary shows
  const summary = new SummaryPage(page);
  await summary.arrived();
  // Then it says it is a new personal best, and by how much
  await expect(summary.heading).toHaveText('New personal best!');
  await expect(summary.kicker).toHaveText('Pyramid 30 · finished');
  await expect(summary.line).toHaveText('24.0 kJ more than your best of 3 May.');
  // He was first before, alone on the leaderboard, so no new place is named
  await expect(summary.place).toHaveCount(0);
  await expect(summary.workEnergy).toHaveText('132.0');
  expect(await summary.heroIsBest).toBe(true);
  await expect(summary.confetti).toBeVisible();
  // With the ride's numbers
  await expect(summary.stat('Output')).toHaveText('330.1 kJ');
  await expect(summary.stat('Duration')).toHaveText('30:00');
  await expect(summary.stat('Laps')).toHaveText('3 of 3');
  await expect(summary.stat('Average power')).toHaveText('183 W');
  await expect(summary.stat('Max power')).toHaveText('183 W');
  await expect(summary.stat('Average cadence')).toHaveText('86 rpm');
  await expect(summary.stat('Max cadence')).toHaveText('86 rpm');
  // Its power chart, in words too
  await expect(summary.powerChart).toHaveAttribute('aria-label', /^Power across the ride: /);
  await expect(summary.powerBands).toHaveCount(20);
  await expect(summary.powerAxis).toHaveText(['0:00', '10:00', '20:00', '30:00']);
  // And the intensity it was ridden at, and when
  await expect(summary.meta).toHaveText(
    'Pyramid 30 · Lakeside Park · Intensity 5 → 8 at 0:10 · Wed 14 May 2025, 07:10',
  );
  // The celebration goes for a rider who asked for less motion
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(summary.confetti).toBeHidden();
  // And the ways on are there
  await expect(summary.rideAgain).toHaveAttribute('href', '/routes/pyramid-30/ride');
  await expect(summary.done).toHaveAttribute('href', '/');
  await expect(summary.seeLeaderboard).toHaveAttribute('href', '/routes/pyramid-30');
});

test('the first finished ride on a route is a new personal best', async ({
  page,
  device,
  bluetooth,
}) => {
  await prepare(page, device);
  // Maya's best is not Quinn's
  await device.addSteadyRide({ rider: 2, routeId: 'pyramid-30', watts: 250, startedAt: MAY_3 });
  const summary = await finish(page, await startRide(page, bluetooth));
  await expect(summary.heading).toHaveText('New personal best!');
  await expect(summary.line).toHaveText(
    'Your first ride on Pyramid 30 sets the mark to beat. You are 2nd of 2 on this route.',
  );
  await expect(summary.confetti).toBeVisible();
  await expect(summary.meta).toHaveText(
    'Pyramid 30 · Lakeside Park · Intensity 5 · Wed 14 May 2025, 07:10',
  );
});

test('a finished ride that does not beat the best says how close it came', async ({
  page,
  device,
  bluetooth,
}) => {
  await prepare(page, device);
  // Given a best of 180.0 kJ
  await device.addSteadyRide({ rider: 1, routeId: 'pyramid-30', watts: 250, startedAt: MAY_3 });
  const summary = await finish(page, await startRide(page, bluetooth));
  await expect(summary.heading).toHaveText('Ride complete');
  await expect(summary.line).toHaveText('48.0 kJ off your best of 180.0 kJ, set on 3 May.');
  await expect(summary.workEnergy).toHaveText('132.0');
  expect(await summary.heroIsBest).toBe(false);
  await expect(summary.confetti).toHaveCount(0);
});

test('a ride ended early is saved, marked, and not counted for the best', async ({
  page,
  device,
  bluetooth,
}) => {
  await prepare(page, device);
  const ride = await startRide(page, bluetooth);
  await ride.pass(330);
  await ride.pause.click();
  await ride.freeTime();
  await new PauseDialog(page).endRide.click();
  await new EndRideDialog(page).endRide.click();
  const summary = new SummaryPage(page);
  await summary.arrived();
  await expect(summary.heading).toHaveText('Ride saved');
  await expect(summary.kicker).toHaveText('Pyramid 30 · ended early at 5:30');
  await expect(summary.line).toHaveText(
    'A ride ended early is kept, but it can never become your best.',
  );
  await expect(summary.endedEarlyTag).toBeVisible();
  await expect(summary.workEnergy).toHaveText('5.5');
  await expect(summary.stat('Duration')).toHaveText('5:30 of 30:00');
  await expect(summary.stat('Laps')).toHaveText('0 of 3');
  await expect(summary.confetti).toHaveCount(0);
  // The chart keeps the whole route's length, so the ride stops part of the way along
  await expect(summary.powerAxis).toHaveText(['0:00', '10:00', '20:00', '30:00']);
});

test('a past ride opened from the history is read-only', async ({ page, device }) => {
  await prepare(page, device);
  await device.addSteadyRide({ rider: 1, routeId: 'pyramid-30', watts: 250, startedAt: MAY_3 });
  // Given a past ride opened from the history
  const history = new HistoryPage(page);
  await history.open();
  await history.row(0).link.click();
  const summary = new SummaryPage(page);
  await summary.arrived();
  // Then the summary is read-only: the ride, the way back, no celebration and no Ride again
  await expect(summary.heading).toHaveText('Personal best');
  await expect(summary.kicker).toHaveText('Pyramid 30 · Sat 3 May');
  await expect(summary.line).toHaveText('Your best on Pyramid 30.');
  await expect(summary.workEnergy).toHaveText('180.0');
  await expect(summary.stat('Output')).toHaveText('450.0 kJ');
  await expect(summary.powerBands).toHaveCount(20);
  await expect(summary.confetti).toHaveCount(0);
  await expect(summary.rideAgain).toHaveCount(0);
  await expect(summary.done).toHaveCount(0);
  await expect(summary.backToHistory).toHaveAttribute('href', '/history');
  await summary.historyLink.click();
  await expect(history.heading).toBeVisible();
});

test('a ride that is another rider’s, or not on the device, is not found', async ({
  page,
  device,
}) => {
  await prepare(page, device);
  await device.addSteadyRide({ rider: 2, routeId: 'pyramid-30', watts: 250, id: 'mayas' });
  const summary = new SummaryPage(page);
  const notFound = new NotFoundPage(page);
  await summary.open('mayas');
  await expect(notFound.heading).toBeVisible();
  await summary.open('nowhere');
  await expect(notFound.heading).toBeVisible();
});
