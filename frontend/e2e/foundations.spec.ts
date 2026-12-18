import { test, expect } from './fixtures/test';
import { HomePage } from './pages/home.page';
test('the home heading uses a bundled font served by the app itself', async ({
  page,
  baseURL,
  device,
}) => {
  await device.quinn();
  // Given the app in a browser that blocks every request off localhost (the guard fixture)
  const home = new HomePage(page);
  // When the home page renders
  await home.open();
  // Then its heading uses Barlow Condensed or Inter, loaded from the app's own origin
  const family = await home.headingFontFamily();
  expect(['Inter', 'Barlow Condensed']).toContain(family);
  expect(await home.hasLoadedFont(family)).toBe(true);
  const origins = await home.loadedFontOrigins();
  expect(origins.length).toBeGreaterThan(0);
  expect(new Set(origins)).toEqual(new Set([new URL(baseURL!).origin]));
});
