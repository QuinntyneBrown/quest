import { test, expect } from '@playwright/test';
import { HomePage } from './pages/home.page';
test('@critical opening the built app renders one heading without errors', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  const home = new HomePage(page);
  await home.open();
  await expect(home.heading).toHaveCount(1);
  expect(errors).toEqual([]);
});
