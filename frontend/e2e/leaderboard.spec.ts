import type { SeedRide } from './fixtures/device';
import { test, expect } from './fixtures/test';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';
import { RouteDetailsPage } from './pages/route-details.page';
import { SummaryPage } from './pages/summary.page';

const at = (month: number, day: number) => new Date(2025, month - 1, day, 7).getTime();
const ride = (rider: number, workEnergyKj: number, startedAt: number, more = {}): SeedRide => ({
  rider,
  routeId: 'pyramid-30',
  startedAt,
  duration: 1800,
  outputKj: workEnergyKj + 110,
  workEnergyKj,
  ...more,
});

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date(2025, 4, 14, 7, 10) });
});

test('@critical the leaderboard ranks each rider once by their best, ties to the earlier best', async ({
  page,
  device,
}) => {
  // Given riders with bests: Quinn and Dev level, Dev's set first; Sam never finished
  await device.riders(['Quinn', 'Maya', 'Dev', 'Sam'], 'Quinn');
  await device.addRides([
    ride(1, 170, at(4, 22)),
    ride(1, 182, at(5, 3)),
    ride(2, 196.4, at(5, 9)),
    ride(2, 150, at(5, 1)),
    ride(3, 182, at(4, 20)),
    ride(4, 250, at(5, 12), { endedEarly: true }),
    { ...ride(4, 300, at(5, 13)), routeId: 'tabata-ladder-20' },
  ]);
  // When anyone opens the route
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  // Then each rider is listed once by their best, highest first, with the kJ and the date;
  // the tie goes to Dev, who set it first; Sam, who never finished, is absent
  await expect(details.leaderboardRows).toHaveText([
    '1st Maya 9 May 196.4 kJ',
    '2nd Dev 20 Apr 182.0 kJ',
    '3rd Quinn You 3 May 182.0 kJ',
  ]);
  // First place carries a trophy, and the rider's own row is marked
  await expect(details.leaderboardTrophy).toHaveCount(1);
  await expect(details.leaderboardYou).toContainText('Quinn');
  await expect(details.leaderboardYou).toHaveCount(1);
});

test('a route nobody has finished says so', async ({ page, device }) => {
  await device.riders(['Quinn', 'Maya'], 'Quinn');
  await device.addRides([ride(2, 250, at(5, 12), { endedEarly: true })]);
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  await expect(details.leaderboardHeading).toBeVisible();
  await expect(details.leaderboardEmpty).toBeVisible();
  await expect(details.leaderboardRows).toHaveCount(0);
});

test('a new best that moves the rider up names the new place on the summary', async ({
  page,
  device,
  bluetooth,
}) => {
  // Given Quinn 3rd with 108.0 kJ, behind Maya's 120.0 and Dev's 140.0
  await device.riders(['Quinn', 'Maya', 'Dev'], 'Quinn');
  await device.addSteadyRide({ rider: 1, routeId: 'pyramid-30', watts: 150, startedAt: at(5, 3) });
  await device.addRides([ride(2, 120, at(5, 9)), ride(3, 140, at(5, 10))]);
  // When Quinn rides 132.0 kJ, a new best that passes Maya
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  await bluetooth.d1(86);
  await bluetooth.d2(12);
  const riding = new RidePage(page);
  await riding.pass(1800);
  await riding.redraw();
  await riding.freeTime();
  const summary = new SummaryPage(page);
  await summary.arrived();
  // Then the summary says he is 2nd
  await expect(summary.heading).toHaveText('New personal best!');
  await expect(summary.place).toHaveText('You’re now 2nd on Pyramid 30');
  // And the leaderboard, a link away, agrees
  await summary.seeLeaderboard.click();
  const details = new RouteDetailsPage(page);
  await expect(details.leaderboardRows).toHaveText([
    '1st Dev 10 May 140.0 kJ',
    '2nd Quinn You 14 May 132.0 kJ',
    '3rd Maya 9 May 120.0 kJ',
  ]);
});
