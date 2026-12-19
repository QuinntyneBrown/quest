import { test, expect } from './fixtures/test';
import { AppHeader } from './pages/app-header';
import { HomePage } from './pages/home.page';
import { RideSetupPage } from './pages/ride-setup.page';

const RELEASED = { listeners: 0, subscribed: false, connected: false };

test.beforeEach(async ({ page, device, bluetooth }) => {
  await page.clock.install();
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.open();
  await bluetooth.offer();
  await setup.connectBike();
});

test('@critical a connected bike is sent one keepalive each second', async ({
  page,
  bluetooth,
}) => {
  // Given a connected bike
  const setup = new RideSetupPage(page);
  await setup.holdTime();
  const before = await bluetooth.keepalives();
  // When 3 seconds pass
  await setup.pass(3000);
  // Then 3 keepalive frames were written
  expect((await bluetooth.keepalives()) - before).toBe(3);
  expect((await bluetooth.writes()).at(-1)).toEqual([0xf0, 0xa0, 0x01, 0x01, 0x92]);
});

test('leaving the ride flow stops the keepalive and removes every listener', async ({
  page,
  bluetooth,
}) => {
  // Given a connected bike
  const setup = new RideSetupPage(page);
  expect(await bluetooth.held()).toEqual({ listeners: 2, subscribed: true, connected: true });
  // When the rider leaves the ride flow
  await new AppHeader(page).link('Routes').click();
  await expect(new HomePage(page).heading).toContainText('What are we riding');
  await expect.poll(() => bluetooth.held()).toEqual(RELEASED);
  await setup.holdTime();
  // Then no further keepalive is written and no notification listener remains
  const before = await bluetooth.keepalives();
  await setup.pass(5000);
  expect(await bluetooth.keepalives()).toBe(before);
});

test('closing Quest stops the keepalive and removes every listener', async ({
  page,
  bluetooth,
}) => {
  const setup = new RideSetupPage(page);
  await setup.closeQuest();
  await expect.poll(() => bluetooth.held()).toEqual(RELEASED);
  await setup.holdTime();
  const before = await bluetooth.keepalives();
  await setup.pass(5000);
  expect(await bluetooth.keepalives()).toBe(before);
});

test('coming back to ride setup after leaving asks for the bike again', async ({ page }) => {
  const setup = new RideSetupPage(page);
  await new AppHeader(page).link('Routes').click();
  await expect(new HomePage(page).heading).toContainText('What are we riding');
  await page.goBack();
  await expect(setup.notConnected).toBeVisible();
  await expect(setup.connect).toBeVisible();
});
