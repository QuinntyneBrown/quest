import { test, expect } from './fixtures/test';
import { RideSetupPage } from './pages/ride-setup.page';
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
  await expect(player.frame).toHaveCount(0);
});
