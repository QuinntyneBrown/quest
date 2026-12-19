import { test, expect } from './fixtures/test';
import { HomePage } from './pages/home.page';
import { NotFoundPage } from './pages/not-found.page';
import { RideSetupPage } from './pages/ride-setup.page';
import { RouteDetailsPage } from './pages/route-details.page';

test.beforeEach(async ({ device }) => {
  await device.quinn();
});

test('@critical choosing a route and Ride this route makes it the route of the next ride', async ({
  page,
  baseURL,
}) => {
  // Given the route list
  const home = new HomePage(page);
  await home.open();
  // When the rider chooses Pyramid 30
  await home.route('Pyramid 30').click();
  const details = new RouteDetailsPage(page);
  await expect(details.heading).toHaveText('Pyramid 30');
  await expect(details.meta).toHaveText('30 min · 3 laps · 9 Work segments');
  await expect(details.description).toContainText('Short, long, short.');
  // and Ride this route
  await details.rideThisRoute.click();
  // Then ride setup shows Pyramid 30 as the route of the next ride
  const setup = new RideSetupPage(page);
  await expect(setup.heading).toBeVisible();
  await expect(page).toHaveURL(baseURL + '/routes/pyramid-30/ride');
  await expect(setup.routeName).toHaveText('Pyramid 30');
  await expect(setup.routeMeta).toHaveText('30 min · 3 laps');
  await expect(setup.routeProfile).toHaveAccessibleName(
    'Pyramid 30: warm-up, then 3 laps of 6 segments, then cool-down',
  );
});

test('route details draw the target resistance of every segment and the laps', async ({ page }) => {
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  await expect(details.profile).toHaveAccessibleName(
    'Pyramid 30: warm-up, then 3 laps of 6 segments, then cool-down. Target resistance from 8 to 24.',
  );
  await expect(details.targets).toHaveCount(20);
  await expect(details.targets.first()).toHaveText('10');
  await expect(details.targets.nth(3)).toHaveText('24');
  await expect(details.targets.last()).toHaveText('8');
  await expect(details.rulerParts).toHaveText([
    'Warm-up 0:00',
    'Lap 1 5:00',
    'Lap 2 11:40',
    'Lap 3 18:20',
    'Cool-down 25:00',
  ]);
});

test('each route has its own details and its own ride setup', async ({ page }) => {
  const details = new RouteDetailsPage(page);
  await details.open('sprint-sixes-25');
  await expect(details.heading).toHaveText('Sprint Sixes 25');
  await expect(details.meta).toHaveText('25 min · 2 laps · 8 Work segments');
  await details.rideThisRoute.click();
  await expect(new RideSetupPage(page).routeName).toHaveText('Sprint Sixes 25');
});

test('route details and ride setup lead back to the routes', async ({ page, baseURL }) => {
  const details = new RouteDetailsPage(page);
  await details.open('pyramid-30');
  await details.backToRoutes.click();
  await expect(new HomePage(page).heading).toContainText('What are we riding');
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await setup.changeRoute.click();
  await expect(page).toHaveURL(baseURL + '/');
});

test('an unknown route shows the not-found page', async ({ page, baseURL }) => {
  // Given /routes/unknown, when it opens
  await new RouteDetailsPage(page).open('unknown');
  // Then the not-found page shows, at the address that was asked for
  const notFound = new NotFoundPage(page);
  await expect(notFound.heading).toBeVisible();
  await expect(page).toHaveURL(baseURL + '/routes/unknown');
  // And so it does for a ride on a route that is not shipped
  await new RideSetupPage(page).openFor('unknown');
  await expect(notFound.heading).toBeVisible();
});

test('Start ride waits for the bike, and says why', async ({ page }) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30', '?simulate');
  await expect(setup.startRide).toBeDisabled();
  await expect(setup.startNote).toHaveText('Connect your bike to start');
  await setup.connectBike();
  await expect(setup.startRide).toBeEnabled();
  await expect(setup.startNote).toHaveText('Pyramid 30 · Lakeside Park · 30 min');
});

test.describe('a browser without Web Bluetooth', () => {
  test.use({ webBluetooth: false });
  test('Start ride says riding needs Chrome or Edge', async ({ page }) => {
    const setup = new RideSetupPage(page);
    await setup.openFor('pyramid-30');
    await expect(setup.startRide).toBeDisabled();
    await expect(setup.startNote).toHaveText('Riding needs Chrome or Edge');
  });
});
