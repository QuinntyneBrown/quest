import { test, expect } from './fixtures/test';
import { AppHeader } from './pages/app-header';
import { HomePage } from './pages/home.page';
import { RidersPage } from './pages/riders.page';

// Every screen that exists before a ride. The ride screen itself has no header (L2-030 AC4);
// the slice that builds it proves that.
const SCREENS_BEFORE_A_RIDE = [
  '/',
  '/history',
  '/playlist',
  '/routes/pyramid-30',
  '/routes/pyramid-30/ride',
  '/rides/unknown-ride',
  '/nowhere',
];

test('@critical every screen before a ride shows who is riding and lets them switch', async ({
  page,
  device,
  baseURL,
}) => {
  // Given Quinn is riding
  await device.riders(['Quinn', 'Maya'], 'Quinn');
  const header = new AppHeader(page);
  for (const path of SCREENS_BEFORE_A_RIDE) {
    // When any screen before a ride is shown
    await page.goto(path);
    // Then the header shows Quinn and Switch rider
    await expect(header.riderSwitch('Quinn'), path).toBeVisible();
  }
  // And the switch opens the riders page
  await header.riderSwitch('Quinn').click();
  const riders = new RidersPage(page);
  await expect(riders.heading).toBeVisible();
  expect(riders.url).toBe(baseURL + '/riders');
});

test('switching rider shows the other rider, and keeps them through a reload', async ({
  page,
  device,
}) => {
  await device.riders(['Quinn', 'Maya'], 'Quinn');
  const header = new AppHeader(page);
  await new HomePage(page).open();
  await header.riderSwitch('Quinn').click();
  await new RidersPage(page).rider('Maya').click();
  await expect(header.riderSwitch('Maya')).toBeVisible();
  await expect(header.riderSwitch('Quinn')).toBeHidden();
  await page.reload();
  await expect(header.riderSwitch('Maya')).toBeVisible();
});

test("switching rider changes neither rider's own choices", async ({ page, device }) => {
  // Given Quinn and Maya, each with their own look and scenery
  await device.riders(
    [
      { name: 'Quinn', lookId: 'racer', sceneryId: 'lakeside' },
      { name: 'Maya', lookId: 'climber', sceneryId: 'alpine' },
    ],
    'Quinn',
  );
  const before = await device.stored();
  // When Maya takes over, and Quinn after her
  const header = new AppHeader(page);
  const riders = new RidersPage(page);
  await new HomePage(page).open();
  await header.riderSwitch('Quinn').click();
  await riders.rider('Maya').click();
  await header.riderSwitch('Maya').click();
  await riders.rider('Quinn').click();
  await expect(header.riderSwitch('Quinn')).toBeVisible();
  // Then each rider's look and scenery are as they were
  const after = await device.stored();
  expect(after.riders).toEqual(before.riders);
  expect(after.currentId).toBe(before.currentId);
});
