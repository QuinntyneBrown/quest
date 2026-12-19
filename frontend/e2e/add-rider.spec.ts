import { test, expect } from './fixtures/test';
import { AddRiderDialog } from './pages/add-rider.dialog';
import { AppHeader } from './pages/app-header';
import { HomePage } from './pages/home.page';
import { RidersPage } from './pages/riders.page';

test('@critical adding a rider makes them current, now and the next time Quest opens', async ({
  page,
}) => {
  // Given the riders page
  const riders = new RidersPage(page);
  await riders.open();
  await riders.addRider.click();
  const dialog = new AddRiderDialog(page);
  await expect(dialog.name).toBeFocused();
  // When the rider adds "Quinn"
  await dialog.add('Quinn');
  // Then Quinn is the current rider
  const header = new AppHeader(page);
  await expect(new HomePage(page).heading).toContainText('What are we riding');
  await expect(header.riderSwitch('Quinn')).toBeVisible();
  // And is offered the next time Quest opens
  await page.reload();
  await expect(header.riderSwitch('Quinn')).toBeVisible();
  await riders.open();
  await expect(riders.rider('Quinn')).toHaveAttribute('aria-current', 'true');
});

test('a name that is a duplicate, empty or too long is refused with its message', async ({
  page,
  device,
}) => {
  // Given a rider "Quinn"
  await device.riders(['Quinn']);
  const riders = new RidersPage(page);
  await riders.open();
  await riders.addRider.click();
  const dialog = new AddRiderDialog(page);

  // When the rider adds " quinn "
  await dialog.add(' quinn ');
  await expect(dialog.error).toContainText('Quinn is already riding here.');
  await expect(dialog.name).toHaveAttribute('aria-invalid', 'true');
  await expect(dialog.name).toBeFocused();

  // an empty name
  await dialog.add('');
  await expect(dialog.error).toHaveText('Enter your name.');

  // or 31 characters
  await dialog.add('x'.repeat(31));
  await expect(dialog.error).toHaveText('Use 30 characters or fewer. This name has 31.');

  // Then each is refused, and no rider is added
  await dialog.cancel.click();
  await expect(dialog.dialog).toBeHidden();
  await expect(riders.names).toHaveText(['Quinn', 'Add a rider']);
  await page.reload();
  await expect(riders.names).toHaveText(['Quinn', 'Add a rider']);
});

test('a duplicate offers the rider who is already here', async ({ page, device }) => {
  await device.riders(['Quinn', 'Maya']);
  const riders = new RidersPage(page);
  await riders.open();
  await riders.addRider.click();
  const dialog = new AddRiderDialog(page);
  await dialog.add('QUINN');
  await dialog.pickInstead('Quinn').click();
  await expect(new AppHeader(page).riderSwitch('Quinn')).toBeVisible();
});

test('the dialog keeps focus inside, and Escape closes it and returns focus', async ({ page }) => {
  const riders = new RidersPage(page);
  await riders.open();
  await riders.addRider.click();
  const dialog = new AddRiderDialog(page);
  await expect(dialog.name).toBeFocused();
  for (let presses = 0; presses < 6; presses++) {
    await page.keyboard.press('Tab');
    expect(await dialog.holdsFocus()).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog.dialog).toBeHidden();
  await expect(riders.addRider).toBeFocused();
  await expect(riders.names).toHaveText(['Add a rider']);
});
