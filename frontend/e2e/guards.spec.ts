import { test } from './fixtures/test';
import { HomePage } from './pages/home.page';
test.beforeEach(async ({ page }) => {
  await new HomePage(page).open();
});
test.fail('unexpected requestDevice fails even if caught', async ({ page }) => {
  await page.evaluate(async () => {
    const bluetooth = (
      navigator as Navigator & { bluetooth?: { requestDevice(): Promise<unknown> } }
    ).bluetooth;
    if (bluetooth && Object.hasOwn(navigator, 'bluetooth'))
      await bluetooth.requestDevice().catch(() => {});
  });
});
test.fail('external fetch fails even if caught', async ({ page }) => {
  await page.evaluate(() => fetch('https://example.com').catch(() => {}));
});
test.fail('console errors fail the spec', async ({ page }) => {
  await page.evaluate(() => console.error('guard probe'));
});
test.fail('uncaught exceptions fail the spec', async ({ page }) => {
  await page.goto('about:blank');
  await Promise.all([
    page.waitForEvent('pageerror'),
    page.evaluate(() => {
      queueMicrotask(() => {
        throw new Error('guard probe');
      });
    }),
  ]);
});
