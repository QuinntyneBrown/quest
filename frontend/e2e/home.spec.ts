import { readFileSync } from 'node:fs';
import { test, expect } from './fixtures/test';
import { HomePage } from './pages/home.page';
test('@critical opening the built app renders one heading without errors', async ({
  page,
  device,
}) => {
  await device.quinn();
  const home = new HomePage(page);
  await home.open();
  await expect(home.heading).toHaveCount(1);
});

test('@critical the home page offers every route with its length, its laps and its profile', async ({
  page,
  device,
}) => {
  // Given the shipped routes
  await device.quinn();
  const home = new HomePage(page);
  // When the rider opens the home page
  await home.open();
  await expect(home.heading).toHaveText('What are we riding, Quinn?');
  // Then each route shows its name, its length in minutes and its laps
  await expect(home.routeNames).toHaveText([
    'Pyramid 30',
    'Tabata Ladder 20',
    'Sprint Sixes 25',
    'Threshold Steps 40',
    'Long Climb 45',
  ]);
  await expect(home.routeMeta('Pyramid 30')).toHaveText('30 min · 3 laps');
  await expect(home.routeMeta('Tabata Ladder 20')).toHaveText('20 min · 3 laps');
  await expect(home.routeMeta('Sprint Sixes 25')).toHaveText('25 min · 2 laps');
  await expect(home.routeMeta('Threshold Steps 40')).toHaveText('40 min · 4 laps');
  await expect(home.routeMeta('Long Climb 45')).toHaveText('45 min · 3 laps');
  // And a profile of its segments, said in words too
  await expect(home.profile('Pyramid 30')).toHaveAccessibleName(
    'Pyramid 30: warm-up, then 3 laps of 6 segments, then cool-down',
  );
  await expect(home.bars('Pyramid 30', 'warm-up')).toHaveCount(1);
  await expect(home.bars('Pyramid 30', 'work')).toHaveCount(9);
  await expect(home.bars('Pyramid 30', 'recovery')).toHaveCount(9);
  await expect(home.bars('Pyramid 30', 'cool-down')).toHaveCount(1);
  // And its work bars carry a pattern, not only a colour
  await expect(home.hatches('Pyramid 30')).toHaveCount(9);
  expect(await home.hatchesArePatterns('Pyramid 30')).toBe(true);
  // And the legend names each kind beside its icon
  await expect(home.legend).toHaveText(['Warm-up', 'Work', 'Recovery', 'Cool-down']);
  await expect(home.legendIcons).toHaveCount(4);
});

test('a route card leads to that route', async ({ page, device, baseURL }) => {
  await device.quinn();
  const home = new HomePage(page);
  await home.open();
  await home.route('Sprint Sixes 25').click();
  await expect(page).toHaveURL(baseURL + '/routes/sprint-sixes-25');
});

test('the home page says so when the routes cannot be read, and tries again', async ({
  page,
  device,
}) => {
  await device.quinn();
  const home = new HomePage(page);
  await home.failRoutes();
  await home.open();
  await expect(home.routesError).toContainText("Quest couldn't load the routes");
  await home.restoreRoutes();
  await home.tryAgain.click();
  await expect(home.routeNames).toHaveCount(5);
});

// L2-036 AC1
test('Routes identifies the installed version', async ({ page, device }) => {
  await device.quinn();
  const home = new HomePage(page);
  await home.open();
  await expect(home.version).toBeVisible();
  await expect(home.version).toHaveText('Quest v' + readFileSync('../VERSION', 'utf8').trim());
});
