import type { Page } from '@playwright/test';
import type { FakeBluetooth } from './fixtures/fake-bluetooth';
import { test, expect } from './fixtures/test';
import { FullMapDialog } from './pages/full-map.dialog';
import { PauseDialog } from './pages/pause.dialog';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

/** Starts a ride in Lakeside Park at 90 rpm with its map drawn. */
const startRide = async (page: Page, bluetooth: FakeBluetooth) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  const ride = new RidePage(page);
  await ride.redrawUntil(() => ride.mapDrawn.isVisible());
  await bluetooth.d1(90);
  return ride;
};

test.beforeEach(async ({ page, device }) => {
  await page.clock.install();
  await device.quinn();
});

test('@critical tapping the map opens the full map, and the ride goes on behind it', async ({
  page,
  bluetooth,
}) => {
  const ride = await startRide(page, bluetooth);
  // Into the second lap of the route: 12:10
  await ride.pass(730);
  await ride.redraw();
  // Given the map, when the rider taps it
  await ride.map.click();
  const map = new FullMapDialog(page);
  await ride.redrawUntil(() => map.drawn.isVisible());
  // Then the full map shows the loop, the ridden part and the rider, with the lap and the place
  await expect(map.dialog('Lakeside Park')).toBeVisible();
  await expect(map.lap).toHaveText('Lap 2 of 3');
  await expect(map.legend).toHaveText([
    'The loop',
    'Ridden this lap',
    'You, and the way you are riding',
  ]);
  await expect(map.drawing).toHaveAttribute('aria-hidden', 'true');
  // 730 s at 9 m a second is 6570 m: six times round a loop a little under 973 m, and 76% of
  // the seventh
  expect(await map.ridden()).toBe(76);
  // And given it is open, the clock keeps running and the rider keeps moving
  await expect(ride.clock).toHaveText('12:10');
  await ride.pass(10);
  await ride.redraw();
  await expect(ride.clock).toHaveText('12:20');
  expect(await map.ridden()).toBe(85);
  // The bike still has the target of the segment being ridden: the map changed nothing
  expect((await bluetooth.targets()).at(-1)).toBe(20);
});

test('Escape, the close button and a tap outside close the map, and focus returns to it', async ({
  page,
  bluetooth,
}) => {
  const ride = await startRide(page, bluetooth);
  const map = new FullMapDialog(page);
  const open = async () => {
    await ride.redrawUntil(() => map.drawn.isVisible());
    await expect(map.dialog('Lakeside Park')).toBeVisible();
  };
  // Opened from the keyboard, with Enter
  await ride.map.focus();
  await page.keyboard.press('Enter');
  await open();
  // L2-038: Focus starts on Close and cycles between the two controls inside the map.
  await expect(map.close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(map.fullscreen).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(map.close).toBeFocused();
  // The close button is a target of at least 44 by 44 px
  // once the map has finished opening: it grows into place for a fifth of a second
  await expect.poll(async () => (await map.closeSize()).width).toBeGreaterThanOrEqual(44);
  expect((await map.closeSize()).height).toBeGreaterThanOrEqual(44);
  // Escape closes it, and focus returns to the map
  await page.keyboard.press('Escape');
  await expect(map.dialog('Lakeside Park')).toHaveCount(0);
  await expect(ride.map).toBeFocused();
  // Space on the map opens it too, and does not pause the ride
  await page.keyboard.press('Space');
  await open();
  await expect(new PauseDialog(page).dialog).toHaveCount(0);
  await map.close.click();
  await expect(map.dialog('Lakeside Park')).toHaveCount(0);
  await expect(ride.map).toBeFocused();
  // A tap outside closes it
  await ride.map.click();
  await open();
  await map.pressOutside();
  await expect(map.dialog('Lakeside Park')).toHaveCount(0);
});

test('the map opens with a short animation, and with none under reduced motion', async ({
  page,
  bluetooth,
}) => {
  const ride = await startRide(page, bluetooth);
  const map = new FullMapDialog(page);
  await ride.map.click();
  await ride.redrawUntil(() => map.drawn.isVisible());
  expect(await map.openingAnimation()).not.toBe('none');
  await page.keyboard.press('Escape');
  await expect(map.dialog('Lakeside Park')).toHaveCount(0);
  // Given reduced motion, when the map opens, then it does so without animation
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await ride.map.click();
  await ride.redrawUntil(() => map.drawn.isVisible());
  expect(await map.openingAnimation()).toBe('none');
});
