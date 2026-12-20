import { test, expect } from './fixtures/test';
import { AppHeader } from './pages/app-header';
import { PlaylistPage } from './pages/playlist.page';

const SPRINT = { id: 'Hq7Lb2sWv0c', title: 'Synthwave Sprint Mix', channel: 'Night Drive FM' };
const STAGE = {
  id: 'Zt3mK9qPx1E',
  title: 'Festival Main Stage Live Set',
  channel: 'Pulse Sessions',
};
const TOUR = {
  id: 'Rt8vQm2Lk4A',
  title: 'Le Tour: the mountain stages',
  channel: 'Cycling Archive',
};
const watch = (id: string) => 'https://www.youtube.com/watch?v=' + id;

test.beforeEach(async ({ device, youtube }) => {
  await device.riders(['Quinn', 'Maya'], 'Quinn');
  for (const video of [SPRINT, STAGE, TOUR]) youtube.has(video.id, video.title, video.channel);
});

test('@critical a rider adds a video to their own playlist with no bike connected', async ({
  page,
  device,
}) => {
  // Given a rider with no bike connected, and another rider with a video of their own
  await device.setPlaylist('Maya', [TOUR]);
  const playlist = new PlaylistPage(page);
  // When they open the playlist from the header
  await page.goto('/');
  await new AppHeader(page).link('Playlist').click();
  // Then it is their own, it says it is empty, and no bike was asked for
  await expect(playlist.heading('Quinn')).toBeVisible();
  await expect(playlist.emptyNote).toBeVisible();
  await expect(playlist.lede).toHaveText(
    'Videos you add here play in order during your rides. Saved on this device.',
  );
  // When they add a video's address
  await playlist.addAddress(watch(SPRINT.id));
  // Then it is in the list with its title and channel, and the field is ready for the next
  await expect(playlist.row(SPRINT.title).channel).toHaveText(SPRINT.channel);
  await expect(playlist.address).toHaveValue('');
  await expect(playlist.toast.title).toHaveText('Added “Synthwave Sprint Mix”');
  // And a second, by its short address, goes to the end
  await playlist.addAddress('https://youtu.be/' + STAGE.id + '?t=42');
  await expect(playlist.rows).toHaveCount(2);
  await expect(playlist.titles).toHaveText([SPRINT.title, STAGE.title]);
  await expect(playlist.lede).toHaveText(
    '2 videos · plays in this order during your rides. Saved on this device.',
  );
  // And it is kept on the device, for this rider only
  expect(await device.playlist('Quinn')).toEqual([SPRINT.id, STAGE.id]);
  expect(await device.playlist('Maya')).toEqual([TOUR.id]);
  // (a Bluetooth call nobody expected fails the spec by itself)
});

test('an address that is not a YouTube video is refused, and nothing is added', async ({
  page,
  device,
}) => {
  await device.setPlaylist('Quinn', [SPRINT]);
  const playlist = new PlaylistPage(page);
  await playlist.open();
  await expect(playlist.rows).toHaveCount(1);
  // Not a YouTube address
  await playlist.addAddress('https://example.com/x');
  await expect(playlist.refusal).toHaveText('That isn’t a YouTube link. Nothing was added.');
  await expect(playlist.address).toHaveAttribute('aria-invalid', 'true');
  await expect(playlist.address).toBeFocused();
  await expect(playlist.address).toHaveValue('https://example.com/x');
  // An ID of 10 characters
  await playlist.addAddress('https://www.youtube.com/watch?v=Hq7Lb2sWv0');
  await expect(playlist.refusal).toHaveText(
    'We couldn’t find a video in that link. Nothing was added.',
  );
  // A video YouTube does not have
  await playlist.addAddress(watch('AAAAAAAAAAA'));
  await expect(playlist.refusal).toHaveText(
    'We couldn’t find that video on YouTube. Nothing was added.',
  );
  // A video already in the playlist
  await playlist.addAddress(watch(SPRINT.id));
  await expect(playlist.refusal).toHaveText('That video is already in your playlist.');
  // Nothing
  await playlist.addAddress('   ');
  await expect(playlist.refusal).toHaveText('Paste a YouTube link to add a video.');
  await expect(playlist.rows).toHaveCount(1);
  expect(await device.playlist('Quinn')).toEqual([SPRINT.id]);
  // The refusal goes when a good address is added
  await playlist.addAddress(watch(STAGE.id));
  await expect(playlist.rows).toHaveCount(2);
  await expect(playlist.refusal).toHaveCount(0);
  await expect(playlist.address).not.toHaveAttribute('aria-invalid');
});

test('removing and moving videos survives a reload, and a removal can be undone', async ({
  page,
  device,
}) => {
  await device.setPlaylist('Quinn', [SPRINT, STAGE, TOUR]);
  const playlist = new PlaylistPage(page);
  await playlist.open();
  await expect(playlist.titles).toHaveText([SPRINT.title, STAGE.title, TOUR.title]);
  // The first cannot go up, nor the last down
  await expect(playlist.row(SPRINT.title).up).toBeDisabled();
  await expect(playlist.row(TOUR.title).down).toBeDisabled();
  // When the last is moved up, by keyboard
  await playlist.row(TOUR.title).up.focus();
  await page.keyboard.press('Enter');
  await expect(playlist.titles).toHaveText([SPRINT.title, TOUR.title, STAGE.title]);
  // Then focus stays on the button that moved it
  await expect(playlist.row(TOUR.title).up).toBeFocused();
  // When the first is removed
  await playlist.row(SPRINT.title).remove.click();
  await expect(playlist.titles).toHaveText([TOUR.title, STAGE.title]);
  await expect(playlist.toast.title).toHaveText('Removed “Synthwave Sprint Mix”');
  // Then the change is kept on the device and survives a reload
  expect(await device.playlist('Quinn')).toEqual([TOUR.id, STAGE.id]);
  await page.reload();
  await expect(playlist.titles).toHaveText([TOUR.title, STAGE.title]);
  // And Undo puts a removed video back in its place
  await playlist.row(STAGE.title).remove.click();
  await expect(playlist.rows).toHaveCount(1);
  await playlist.toast.undo.click();
  await expect(playlist.titles).toHaveText([TOUR.title, STAGE.title]);
  expect(await device.playlist('Quinn')).toEqual([TOUR.id, STAGE.id]);
  await expect(playlist.toast.toast).toHaveCount(0);
});

test('a video is dragged by its handle to a new place', async ({ page, device }) => {
  await device.setPlaylist('Quinn', [SPRINT, STAGE, TOUR]);
  const playlist = new PlaylistPage(page);
  await playlist.open();
  await expect(playlist.rows).toHaveCount(3);
  await playlist.drag(SPRINT.title, TOUR.title);
  await expect(playlist.titles).toHaveText([STAGE.title, TOUR.title, SPRINT.title]);
  expect(await device.playlist('Quinn')).toEqual([STAGE.id, TOUR.id, SPRINT.id]);
});

test('a title with markup shows as text', async ({ page, youtube }) => {
  const title = '<script>alert("hi")</script> <b>Mega</b> Spin Mix';
  youtube.has('Bn5cW0yTr7M', title, '<i>Club</i> Night');
  const playlist = new PlaylistPage(page);
  await playlist.open();
  await playlist.addAddress(watch('Bn5cW0yTr7M'));
  await expect(playlist.row(title).title).toHaveText(title);
  await expect(playlist.row(title).channel).toHaveText('<i>Club</i> Night');
  expect(await playlist.markupInTitles()).toBe(0);
});

test('with no internet a video is added by its address, and gets its title later', async ({
  page,
  device,
  youtube,
}) => {
  const playlist = new PlaylistPage(page);
  await playlist.open();
  // Given YouTube cannot be reached
  youtube.reachable(false);
  await playlist.addAddress(watch(SPRINT.id));
  // Then the video is kept by its address, and the page says why it has no title
  const address = 'www.youtube.com/watch?v=' + SPRINT.id;
  await expect(playlist.row(address).channel).toHaveText('Title shows when online');
  await expect(playlist.offlineNote).toBeVisible();
  expect(await device.playlist('Quinn')).toEqual([SPRINT.id]);
  // When the page is opened again with the internet back
  youtube.reachable(true);
  await page.reload();
  // Then the title is there, and the notice is gone
  await expect(playlist.row(SPRINT.title).channel).toHaveText(SPRINT.channel);
  await expect(playlist.offlineNote).toHaveCount(0);
});

test('the notice of a change leaves after eight seconds, or when dismissed', async ({
  page,
  device,
}) => {
  await device.setPlaylist('Quinn', [SPRINT, STAGE]);
  await page.clock.install();
  const playlist = new PlaylistPage(page);
  await playlist.open();
  await playlist.row(SPRINT.title).remove.click();
  await expect(playlist.toast.toast).toBeVisible();
  await page.clock.runFor(7000);
  await expect(playlist.toast.toast).toBeVisible();
  await page.clock.runFor(1500);
  await expect(playlist.toast.toast).toHaveCount(0);
  await playlist.row(STAGE.title).remove.click();
  await playlist.toast.dismiss.click();
  await expect(playlist.toast.toast).toHaveCount(0);
  await expect(playlist.emptyNote).toBeVisible();
});

test('a playlist link appends its videos in order and keeps them on reload', async ({
  page,
  youtube,
}) => {
  const list = new PlaylistPage(page);
  youtube.playlist = [TOUR.id, SPRINT.id, TOUR.id];
  await page.goto('/playlist');
  await list.addAddress('https://www.youtube.com/playlist?list=PLtest');
  await expect(list.titles).toHaveText([TOUR.title, SPRINT.title]);
  await page.reload();
  await expect(list.titles).toHaveText([TOUR.title, SPRINT.title]);
  expect(new URL(youtube.embeds[0]).searchParams.get('list')).toBe('PLtest');
});
