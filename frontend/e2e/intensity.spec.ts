import { test, expect } from './fixtures/test';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

test.beforeEach(async ({ page, device, bluetooth }) => {
  await page.clock.install();
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
});

test('@critical raising the intensity raises the target of work segments, at once and from then on', async ({
  page,
  bluetooth,
}) => {
  const ride = new RidePage(page);
  // Given a route is loaded, when the ride starts, then the control is at level 5
  await expect(ride.intensity).toHaveAttribute('aria-valuenow', '5');
  await expect(ride.intensity).toHaveAttribute('aria-valuetext', '5 of 10');
  await expect(ride.intensityBulb).toHaveText('5');
  await expect(ride.filledLevels).toHaveCount(5);
  // Given a work segment with a target resistance of 20
  await ride.pass(300);
  expect((await bluetooth.targets()).at(-1)).toBe(20);
  // When the rider raises the control to 7 during it
  await ride.raiseIntensity.click();
  await ride.raiseIntensity.click();
  await ride.redraw();
  // Then the target resistance becomes 24, within that second
  await expect(ride.intensity).toHaveAttribute('aria-valuetext', '7 of 10');
  expect(await bluetooth.targets()).toEqual([10, 20, 22, 24]);
  await expect(ride.targetResistance).toHaveText('24');
  await expect(ride.resistanceChange).toHaveText('Work +20%');
  await expect(ride.intensityTip).toHaveText('Work +20% from now on');
  await expect(ride.clock).toHaveText('5:00');
  // And the recovery that follows keeps the route's value
  await ride.pass(60);
  await ride.redraw();
  expect((await bluetooth.targets()).at(-1)).toBe(12);
  await expect(ride.targetResistance).toHaveText('12');
  await expect(ride.resistanceChange).toHaveCount(0);
  // And later work segments are scaled by the same factor: 24 × 1.2 is 28.8, sent as 29
  await expect(ride.next).toHaveText('Next: Work · 29 · 2:00');
  await ride.pass(60);
  await ride.redraw();
  expect((await bluetooth.targets()).at(-1)).toBe(29);
  await expect(ride.cueTarget).toHaveText('Target resistance 29');
});

test('a change outside a work segment waits for the next one', async ({ page, bluetooth }) => {
  const ride = new RidePage(page);
  await ride.pass(10);
  await ride.raiseIntensity.click();
  await ride.redraw();
  await expect(ride.intensityTip).toHaveText('Applies to your next Work segment');
  expect(await bluetooth.targets()).toEqual([10]);
  await expect(ride.targetResistance).toHaveText('10');
});

test('the control does not move past 10 or below 1', async ({ page, bluetooth }) => {
  const ride = new RidePage(page);
  await ride.pass(420);
  // Given level 10
  await ride.intensity.focus();
  await page.keyboard.press('End');
  await ride.redraw();
  await expect(ride.intensity).toHaveAttribute('aria-valuenow', '10');
  // 24 × 1.5 is 36, above the bike's 32
  expect((await bluetooth.targets()).at(-1)).toBe(32);
  await expect(ride.resistanceChange).toHaveText('Bike maximum');
  // When the rider raises it, then it does not move
  await expect(ride.raiseIntensity).toBeDisabled();
  const written = (await bluetooth.targets()).length;
  await page.keyboard.press('ArrowUp');
  await ride.redraw();
  await expect(ride.intensity).toHaveAttribute('aria-valuenow', '10');
  expect(await bluetooth.targets()).toHaveLength(written);
  // And the same at 1
  await page.keyboard.press('Home');
  await ride.redraw();
  await expect(ride.intensity).toHaveAttribute('aria-valuenow', '1');
  await expect(ride.lowerIntensity).toBeDisabled();
  await page.keyboard.press('ArrowDown');
  await ride.redraw();
  await expect(ride.intensity).toHaveAttribute('aria-valuenow', '1');
});

test('the control is a slider that works by the arrow keys, by a tap and by dragging', async ({
  page,
}) => {
  const ride = new RidePage(page);
  // It is announced as a slider with its level
  await expect(ride.intensity).toHaveAttribute('aria-valuemin', '1');
  await expect(ride.intensity).toHaveAttribute('aria-valuemax', '10');
  await expect(ride.intensity).toHaveAttribute('aria-orientation', 'vertical');
  // The arrow keys
  await ride.intensity.focus();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowRight');
  await ride.redraw();
  await expect(ride.intensity).toHaveAttribute('aria-valuetext', '7 of 10');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await ride.redraw();
  await expect(ride.intensity).toHaveAttribute('aria-valuetext', '4 of 10');
  // A tap on a level
  await ride.intensityLevel(8).click();
  await ride.redraw();
  await expect(ride.intensity).toHaveAttribute('aria-valuetext', '8 of 10');
  await expect(ride.filledLevels).toHaveCount(8);
  // A drag along the tube
  await ride.dragIntensity(8, 3);
  await ride.redraw();
  await expect(ride.intensity).toHaveAttribute('aria-valuetext', '3 of 10');
  await expect(ride.intensityBulb).toHaveText('3');
});

test.describe('on a phone in portrait', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the control fits, and the cue does not cover it', async ({ page }) => {
    const ride = new RidePage(page);
    await ride.pass(300);
    await ride.redraw();
    await expect(ride.intensity).toBeVisible();
    await expect(ride.raiseIntensity).toBeVisible();
    expect(await ride.scrollsSideways()).toBe(false);
    expect(await ride.cueCovers('qs-intensity')).toBe(false);
  });
});
