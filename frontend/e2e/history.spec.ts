import { test, expect } from './fixtures/test';
import { HistoryPage } from './pages/history.page';
import { HomePage } from './pages/home.page';

/** Wednesday 14 May 2025, at noon where the browser is. */
const NOW = new Date(2025, 4, 14, 12, 0);
const at = (month: number, day: number, hour: number, minute: number, year = 2025) =>
  new Date(year, month - 1, day, hour, minute).getTime();

test.beforeEach(async ({ page, device }) => {
  await page.clock.install({ time: NOW });
  await device.riders(['Quinn', 'Maya'], 'Quinn');
});

test('@critical the history lists only the current rider’s rides, newest first', async ({
  page,
  device,
}) => {
  // Given rides by Quinn and Maya
  await device.addRides([
    {
      rider: 1,
      routeId: 'pyramid-30',
      startedAt: at(4, 8, 7, 12),
      duration: 1800,
      outputKj: 266.04,
      workEnergyKj: 164.2,
    },
    {
      rider: 2,
      routeId: 'pyramid-30',
      startedAt: at(5, 12, 9, 0),
      duration: 1800,
      outputKj: 301,
      workEnergyKj: 190,
    },
    {
      rider: 1,
      routeId: 'pyramid-30',
      startedAt: at(5, 13, 7, 8),
      duration: 1800,
      outputKj: 290.1,
      workEnergyKj: 179.1,
    },
    {
      rider: 1,
      routeId: 'tabata-ladder-20',
      startedAt: at(5, 12, 18, 55),
      duration: 1200,
      outputKj: 192.6,
      workEnergyKj: 118.9,
    },
    {
      rider: 1,
      routeId: 'pyramid-30',
      startedAt: at(5, 10, 7, 30),
      duration: 1062,
      outputKj: 141.2,
      workEnergyKj: 96.3,
      endedEarly: true,
    },
    {
      rider: 1,
      routeId: 'long-climb-45',
      startedAt: at(12, 30, 6, 5, 2024),
      duration: 2700,
      outputKj: 400,
      workEnergyKj: 250,
    },
  ]);
  // When Quinn opens the history
  const history = new HistoryPage(page);
  await history.open();
  // Then only Quinn's rides show, newest first, with date, route, duration and output
  await expect(history.lede).toHaveText('Quinn’s rides on this device, newest first. 5 rides.');
  await expect(history.rows).toHaveCount(5);
  const newest = history.row(0);
  await expect(newest.route).toHaveText('Pyramid 30');
  await expect(newest.when).toHaveText('Yesterday, 07:08');
  await expect(newest.number('Duration')).toHaveText('30:00');
  await expect(newest.number('Output')).toHaveText('290.1kJ');
  await expect(newest.number('Work energy')).toHaveText('179.1kJ');
  await expect(history.row(1).route).toHaveText('Tabata Ladder 20');
  await expect(history.row(1).when).toHaveText('Mon, 18:55');
  // A ride ended early says so in words
  await expect(history.row(2).endedEarly).toBeVisible();
  await expect(history.row(2).number('Duration')).toHaveText('17:42');
  await expect(history.row(2).when).toHaveText('Sat, 07:30');
  await expect(newest.endedEarly).toHaveCount(0);
  await expect(history.row(3).when).toHaveText('Tue 8 Apr, 07:12');
  await expect(history.row(3).number('Output')).toHaveText('266.0kJ');
  await expect(history.row(4).when).toHaveText('Mon 30 Dec 2024, 06:05');
  // And each ride links to its summary
  await expect(newest.link).toHaveAttribute('href', '/rides/ride-3');
});

test('the route filter narrows the list, and says when a route has no rides', async ({
  page,
  device,
}) => {
  await device.addRides([
    {
      rider: 1,
      routeId: 'pyramid-30',
      startedAt: at(5, 13, 7, 8),
      duration: 1800,
      outputKj: 290.1,
      workEnergyKj: 179.1,
    },
    {
      rider: 1,
      routeId: 'tabata-ladder-20',
      startedAt: at(5, 12, 18, 55),
      duration: 1200,
      outputKj: 192.6,
      workEnergyKj: 118.9,
    },
    {
      rider: 1,
      routeId: 'pyramid-30',
      startedAt: at(5, 10, 7, 30),
      duration: 1800,
      outputKj: 280,
      workEnergyKj: 170,
    },
  ]);
  const history = new HistoryPage(page);
  await history.open();
  await expect(history.filter('All routes')).toHaveAttribute('aria-pressed', 'true');
  // A route's chip shows that route's rides alone
  await history.filter('Pyramid 30').click();
  await expect(history.filter('Pyramid 30')).toHaveAttribute('aria-pressed', 'true');
  await expect(history.filter('All routes')).toHaveAttribute('aria-pressed', 'false');
  await expect(history.rows).toHaveCount(2);
  await expect(history.row(0).when).toHaveText('Yesterday, 07:08');
  await expect(history.lede).toContainText('3 rides.');
  // A route with no rides says so, and offers the way back and the route
  await history.filter('Long Climb 45').click();
  await expect(history.noRidesOn('Long Climb 45')).toBeVisible();
  await expect(history.rows).toHaveCount(0);
  await expect(history.rideRoute('Long Climb 45')).toHaveAttribute('href', '/routes/long-climb-45');
  await history.showAllRoutes.click();
  await expect(history.rows).toHaveCount(3);
  await expect(history.filter('All routes')).toHaveAttribute('aria-pressed', 'true');
  // The filter works by keyboard
  await history.filter('Tabata Ladder 20').focus();
  await page.keyboard.press('Enter');
  await expect(history.rows).toHaveCount(1);
});

test('a rider with no rides is shown the way to a route', async ({ page, device }) => {
  // Maya has a ride; Quinn has none
  await device.addRides([
    {
      rider: 2,
      routeId: 'pyramid-30',
      startedAt: at(5, 12, 9, 0),
      duration: 1800,
      outputKj: 301,
      workEnergyKj: 190,
    },
  ]);
  const history = new HistoryPage(page);
  await history.open();
  await expect(history.noRidesYet).toBeVisible();
  await expect(history.lede).toHaveText('Quinn’s rides on this device, newest first.');
  await expect(history.rows).toHaveCount(0);
  await history.chooseRoute.click();
  await expect(new HomePage(page).heading).toBeVisible();
});

test('a single ride is counted as one ride', async ({ page, device }) => {
  await device.addRides([
    {
      rider: 1,
      routeId: 'pyramid-30',
      startedAt: at(5, 14, 7, 8),
      duration: 1800,
      outputKj: 290.1,
      workEnergyKj: 179.1,
    },
  ]);
  const history = new HistoryPage(page);
  await history.open();
  await expect(history.lede).toHaveText('Quinn’s rides on this device, newest first. 1 ride.');
  await expect(history.row(0).when).toHaveText('Today, 07:08');
});
