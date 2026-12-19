import { test, expect } from './fixtures/test';
import { AppHeader } from './pages/app-header';
import { HomePage } from './pages/home.page';

test.describe('a browser without Web Bluetooth', () => {
  test.use({ webBluetooth: false });

  test('@critical says the ride needs Chrome or Edge and offers no Connect', async ({
    page,
    device,
  }) => {
    // Given a browser without Web Bluetooth
    await device.quinn();
    const header = new AppHeader(page);
    // When Quest opens
    const home = new HomePage(page);
    await home.open();
    // Then it shows that the ride needs Chrome or Edge
    await expect(header.unsupportedBanner).toContainText(
      'Quest needs Chrome or Edge to connect to your bike.',
    );
    await expect(header.unsupportedBanner).toContainText(
      'You can still look at routes, your ride history and your playlist here.',
    );
    // And the rest of Quest is still there
    await expect(home.heading).toContainText('What are we riding');
    // And offers no Connect, on any screen
    for (const path of [
      '/',
      '/history',
      '/playlist',
      '/routes/pyramid-30',
      '/routes/pyramid-30/ride',
    ]) {
      await page.goto(path);
      await expect(header.unsupportedBanner, path).toBeVisible();
      await expect(header.connectControls, path).toHaveCount(0);
    }
  });

  test('says so before a rider is chosen too', async ({ page }) => {
    await new HomePage(page).open();
    await expect(new AppHeader(page).unsupportedBanner).toBeVisible();
  });
});

test('a browser with Web Bluetooth shows no such notice', async ({ page, device }) => {
  await device.quinn();
  const home = new HomePage(page);
  await home.open();
  await expect(home.heading).toBeVisible();
  await expect(new AppHeader(page).unsupportedBanner).toHaveCount(0);
});
