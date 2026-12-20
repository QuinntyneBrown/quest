import { test, expect } from './fixtures/test';
import { RideSetupPage } from './pages/ride-setup.page';
// L2-028, L2-029. The server uses the built Azure route and header rules.
test('@critical direct navigation works and missing assets are never HTML', async ({
  page,
  device,
  request,
}) => {
  await device.quinn();
  const setup = new RideSetupPage(page);
  const response = await setup.openFor('pyramid-30');
  await expect(setup.heading).toBeVisible();
  expect(response?.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(response?.headers()['cache-control']).toContain('no-cache');
  expect(response?.headers()['x-content-type-options']).toBe('nosniff');
  expect((await request.get('/routes/missing.json')).status()).toBe(404);
  const script = await page.evaluate(() => Array.from(document.scripts).find((s) => s.src)?.src);
  expect((await request.get(script!)).headers()['cache-control']).toContain('immutable');
});
