import { test, expect } from './fixtures/test';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';
import { EndRideDialog } from './pages/end-ride.dialog';
import { Player } from './pages/player';
const videos = ['aaaaaaaaaaa', 'bbbbbbbbbbb'].map((id, i) => ({
  id,
  title: 'Track ' + (i + 1),
  channel: 'Quest',
}));
test.beforeEach(async ({ device, youtube }) => {
  await device.quinn();
  await device.setPlaylist('Quinn', videos);
  expect(youtube.embeds).toEqual([]);
});
test('@critical the ride plays videos in order and releases the player on leaving', async ({
  page,
  bluetooth,
  youtube,
}) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  expect(youtube.embeds).toEqual([]);
  await bluetooth.offer();
  await setup.startRideOnBike();
  await page.clock.resume();
  const player = new Player(page);
  await expect(player.frame).toBeVisible();
  await expect(player.title).toHaveText('Track 1');
  await player.finish();
  await expect(player.title).toHaveText('Track 2');
  await expect.poll(() => youtube.embeds.length).toBe(2);
  await player.finish();
  await player.button('Play again').click();
  await expect(player.title).toHaveText('Track 1');
  await page.goBack();
  const end = new EndRideDialog(page);
  await expect(end.keepRiding).toBeVisible();
  await end.keepRiding.click();
  await expect(new RidePage(page).pause).toBeVisible();
  await page.goBack();
  await end.endRide.click();
  await expect(player.frame).toHaveCount(0);
});
test('the rider can operate the player while the clock continues', async ({ page, bluetooth }) => {
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  await page.clock.resume();
  const player = new Player(page),
    ride = new RidePage(page);
  const before = await ride.clock.innerText();
  await player.button('Pause video').press('Enter');
  await player.button('Play video').click();
  await player.button('Next video').click();
  await expect(player.title).toHaveText('Track 2');
  await player.button('Previous video').click();
  await player.button('Mute video').click();
  await player.button('Unmute video').click();
  await player.button('Larger player').click();
  await player.button('Smaller player').click();
  const bottom = await player.documentTop();
  await player.button('Move player').click();
  await expect.poll(async () => player.documentTop()).toBeLessThan(bottom);
  await player.dragDown();
  await expect(player.button('Move player')).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => player.documentTop()).toBeCloseTo(bottom, 0);
  await player.button('Hide player').click();
  await expect(player.frame).toBeHidden();
  await player.button('Video').press('Enter');
  await expect(player.frame).toBeVisible();
  await expect(ride.clock).not.toHaveText(before);
});
test('offline rides explain the missing player without requesting an embed', async ({
  page,
  bluetooth,
  youtube,
}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'onLine', { value: false }));
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  await page.clock.resume();
  await expect(new Player(page).offline).toBeVisible();
  expect(youtube.embeds).toEqual([]);
});

test('L2-026 tablet video leaves the map and controls in reach', async ({ page, bluetooth }) => {
  await page.setViewportSize({ width: 960, height: 540 });
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  await page.clock.resume();
  const player = new Player(page);
  const ride = new RidePage(page);
  await expect(player.frame).toBeVisible();
  for (const control of [
    ride.map,
    ride.lowerIntensity,
    player.button('Move player'),
    ride.targetResistance,
  ]) {
    await expect(control).toBeInViewport({ ratio: 1, timeout: 2000 });
  }
});
