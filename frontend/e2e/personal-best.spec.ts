import { test, expect } from './fixtures/test';
import type { SeedRide } from './fixtures/device';
import { HistoryPage } from './pages/history.page';
import { HomePage } from './pages/home.page';
import { RouteDetailsPage } from './pages/route-details.page';

const at = (month: number, day: number, hour = 7) => new Date(2025, month - 1, day, hour).getTime();
/** A finished ride on Pyramid 30 with this much work energy. */
const ride = (rider: number, workEnergyKj: number, startedAt: number, more = {}): SeedRide => ({
  rider,
  routeId: 'pyramid-30',
  startedAt,
  duration: 1800,
  outputKj: workEnergyKj + 110,
  workEnergyKj,
  ...more,
});

test.beforeEach(async ({ page, device }) => {
  await page.clock.install({ time: new Date(2025, 4, 14, 12, 0) });
  await device.riders(['Quinn', 'Maya'], 'Quinn');
});

test('@critical the rider’s best on a route is their finished ride with the most work energy', async ({
  page,
  device,
}) => {
  // Given rides of 170 and 180 kJ by Quinn on a route
  await device.addRides([ride(1, 180, at(5, 3)), ride(1, 170, at(5, 10))]);
  // When route details open
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  // Then Quinn's best is 180 kJ, with the day it was set
  await expect(details.bestValue).toHaveText('180.0');
  await expect(details.bestUnit).toHaveText('kJ work energy');
  await expect(details.bestSet).toHaveText('Set Sat 3 May 2025');
  // And the route's card on the home page carries it
  const home = new HomePage(page);
  await home.open();
  await expect(home.best('Pyramid 30')).toHaveText(/PB\s*180\.0\s*kJ/);
  await expect(home.notRidden('Pyramid 30')).toHaveCount(0);
  await expect(home.notRidden('Tabata Ladder 20')).toBeVisible();
});

test('a rider is shown their own best, never another rider’s higher one', async ({
  page,
  device,
}) => {
  // Given Quinn's best 180 kJ and Maya's 200 kJ
  await device.addRides([ride(1, 180, at(5, 3)), ride(2, 200, at(5, 9))]);
  // When Quinn looks at the route
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  // Then the best is Quinn's own 180 kJ
  await expect(details.bestValue).toHaveText('180.0');
  const home = new HomePage(page);
  await home.open();
  await expect(home.best('Pyramid 30')).toHaveText(/180\.0/);
});

test('a route never ridden to the end shows no best', async ({ page, device }) => {
  // Given a route Quinn only ever ended early, and that Maya has finished
  await device.addRides([
    ride(1, 190, at(5, 3), { endedEarly: true, duration: 1700 }),
    ride(2, 200, at(5, 9)),
  ]);
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  // Then no best shows
  await expect(details.bestValue).toHaveText('—');
  await expect(details.notRiddenYet).toBeVisible();
  await expect(details.bestSet).toHaveCount(0);
  const home = new HomePage(page);
  await home.open();
  await expect(home.notRidden('Pyramid 30')).toBeVisible();
  await expect(home.best('Pyramid 30')).toHaveCount(0);
});

test('the history marks the best ride on each route, and only that one', async ({
  page,
  device,
}) => {
  await device.addRides([
    ride(1, 180, at(5, 3)),
    ride(1, 170, at(5, 10)),
    ride(1, 190, at(5, 12), { endedEarly: true }),
    { ...ride(1, 118.9, at(5, 13)), routeId: 'tabata-ladder-20' },
  ]);
  const history = new HistoryPage(page);
  await history.open();
  await expect(history.rows).toHaveCount(4);
  // Newest first: Tabata (its only ride, so its best), the early end, the 170, the 180
  await expect(history.row(0).pb).toBeVisible();
  await expect(history.row(1).pb).toHaveCount(0);
  await expect(history.row(2).pb).toHaveCount(0);
  await expect(history.row(3).pb).toBeVisible();
});
