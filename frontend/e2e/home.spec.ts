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
