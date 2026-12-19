import type { SeedRide } from './fixtures/device';
import { test, expect } from './fixtures/test';
import { RouteDetailsPage } from './pages/route-details.page';

const at = (month: number, day: number, year = 2025) => new Date(year, month - 1, day, 7).getTime();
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

test('@critical route details show each of the rider’s rides in date order, with the best marked', async ({
  page,
  device,
}) => {
  // Given several finished rides by Quinn on a route, seeded out of order, one ended early,
  // and rides that are not his or not on this route
  await device.addRides([
    ride(1, 182, at(5, 3)),
    ride(1, 164.2, at(4, 8)),
    ride(1, 179.1, at(5, 13)),
    ride(1, 96.3, at(5, 10), { endedEarly: true }),
    ride(1, 171, at(4, 15)),
    ride(1, 176.8, at(4, 22)),
    ride(2, 196.4, at(5, 9)),
    { ...ride(1, 118.9, at(5, 12)), routeId: 'tabata-ladder-20' },
  ]);
  // When he opens the route
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  // Then each ride's work energy shows in order of date, with the best marked
  await expect(details.yourRides).toBeVisible();
  await expect(details.rideRows).toHaveText([
    '8 Apr 164.2 kJ',
    '15 Apr 171.0 kJ',
    '22 Apr 176.8 kJ',
    '3 May 182.0 kJ PB',
    '10 May 96.3 kJ Ended early',
    '13 May 179.1 kJ',
  ]);
  // And the trend draws them: the best larger and labelled, the early end hollow
  await expect(details.trendDots).toHaveCount(6);
  await expect(details.trendBest).toHaveCount(1);
  await expect(details.trendEarly).toHaveCount(1);
  await expect(details.trendLabel).toHaveText('PB');
  // And says them in words for a screen reader
  await expect(details.trend).toHaveAttribute('role', 'img');
  await expect(details.trend).toHaveAttribute(
    'aria-label',
    'Work energy by ride, oldest to newest: 8 Apr 164.2 kJ, 15 Apr 171.0 kJ, 22 Apr 176.8 kJ, 3 May 182.0 kJ best, 10 May 96.3 kJ ended early, 13 May 179.1 kJ',
  );
  await expect(details.ridesShown).toHaveCount(0);
});

test('a route the rider has not ridden shows no rides of theirs', async ({ page, device }) => {
  await device.addRides([ride(2, 196.4, at(5, 9))]);
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  await expect(details.notRiddenYet).toBeVisible();
  await expect(details.yourRides).toHaveCount(0);
  await expect(details.trend).toHaveCount(0);
});

test('one ride alone is listed and drawn, and a ride in another year carries its year', async ({
  page,
  device,
}) => {
  await device.addRides([ride(1, 150, at(12, 30, 2024))]);
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  await expect(details.rideRows).toHaveText(['30 Dec 2024 150.0 kJ PB']);
  await expect(details.trendDots).toHaveCount(1);
});

test('only the latest 20 rides are shown, and the page says so', async ({ page, device }) => {
  await device.addRides(
    Array.from({ length: 23 }, (_, index) => ride(1, 150 + index, at(4, 1 + index))),
  );
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  await expect(details.rideRows).toHaveCount(20);
  await expect(details.rideRows.first()).toHaveText('4 Apr 153.0 kJ');
  await expect(details.rideRows.last()).toHaveText('23 Apr 172.0 kJ PB');
  await expect(details.ridesShown).toHaveText('The latest 20 of 23 rides.');
  await expect(details.trendDots).toHaveCount(20);
});
