import { test, expect } from './fixtures/test';
import { AppHeader } from './pages/app-header';
import { HomePage } from './pages/home.page';
import { RidersPage } from './pages/riders.page';

test('@critical a device with no current rider is asked who is riding', async ({
  page,
  device,
  baseURL,
}) => {
  // Given a device with riders on it and no current rider
  await device.riders(['Quinn', 'Maya']);
  // When Quest opens
  await new HomePage(page).open();
  // Then the riders page asks who is riding and offers the riders and Add a rider
  const riders = new RidersPage(page);
  await expect(riders.heading).toBeVisible();
  expect(riders.url).toBe(baseURL + '/riders');
  await expect(riders.names).toHaveText(['Quinn', 'Maya', 'Add a rider']);
  await expect(riders.addRider).toBeVisible();
  // And nothing in the header leads past it
  await expect(new AppHeader(page).primaryNav).toBeHidden();
});

test('a new device is asked for a first rider', async ({ page }) => {
  await new HomePage(page).open();
  const riders = new RidersPage(page);
  await expect(riders.heading).toBeVisible();
  await expect(riders.names).toHaveText(['Add a rider']);
});

test('every page but the riders page waits for a rider', async ({ page }) => {
  const riders = new RidersPage(page);
  for (const path of ['/history', '/playlist', '/routes/pyramid-30', '/routes/pyramid-30/ride']) {
    await page.goto(path);
    await expect(riders.heading).toBeVisible();
  }
});

test('choosing a rider makes them current, and they stay current after a reload', async ({
  page,
  device,
  baseURL,
}) => {
  // Given riders Quinn and Maya
  await device.riders(['Quinn', 'Maya']);
  const riders = new RidersPage(page);
  await riders.open();
  // When the rider chooses Quinn
  await riders.rider('Quinn').click();
  // Then the home page shows Quinn as riding
  const header = new AppHeader(page);
  await expect(new HomePage(page).heading).toContainText('What are we riding');
  expect(riders.url).toBe(baseURL + '/');
  await expect(header.riderSwitch('Quinn')).toBeVisible();
  // And after a reload Quinn is still current
  await page.reload();
  await expect(header.riderSwitch('Quinn')).toBeVisible();
  // And the switch leads back to the riders, with Quinn marked as the one chosen last
  await header.riderSwitch('Quinn').click();
  await expect(riders.rider('Quinn')).toHaveAttribute('aria-current', 'true');
  await expect(riders.rider('Maya')).not.toHaveAttribute('aria-current');
});

test('a rider name that holds markup is shown as text', async ({ page, device }) => {
  // Given a rider named <b>x</b>
  await device.riders(['<b>x</b>'], '<b>x</b>');
  // When the riders page shows it
  const riders = new RidersPage(page);
  await riders.open();
  // Then the name is literal text
  await expect(riders.names.first()).toHaveText('<b>x</b>');
  await expect(riders.markupFromNames).toHaveCount(0);
  // And so it is in the header
  await new HomePage(page).open();
  const header = new AppHeader(page);
  await expect(header.riderSwitch('<b>x</b>')).toBeVisible();
  await expect(header.markupFromRiderName).toHaveCount(0);
});
