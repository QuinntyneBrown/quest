import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../fixtures/test';
import { RidersPage } from '../pages/riders.page';
import { AddRiderDialog } from '../pages/add-rider.dialog';
import { ConnectBikeDialog } from '../pages/connect-bike.dialog';
import { ReconnectDialog } from '../pages/reconnect.dialog';
import { PlaylistPage } from '../pages/playlist.page';
import { Player } from '../pages/player';
import { Screen } from '../pages/screen';
import { RidePage } from '../pages/ride.page';
import { RideSetupPage } from '../pages/ride-setup.page';
import { FullMapDialog } from '../pages/full-map.dialog';
import { PauseDialog } from '../pages/pause.dialog';
import { EndRideDialog } from '../pages/end-ride.dialog';
import { SummaryPage } from '../pages/summary.page';

// L2-026 and L2-027. Explicit opt-in only.
for (const [width, height] of [
  [1194, 834],
  [1280, 800],
  [1024, 768],
  [390, 844],
  [834, 1194],
]) {
  test(
    'screens and keyboard ride at ' + width + 'x' + height,
    async ({ device, page, bluetooth, youtube }) => {
      test.setTimeout(180000);
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await device.quinn();
      await device.addRides(
        [1, 2].map((day) => ({
          rider: 1,
          routeId: 'pyramid-30',
          startedAt: new Date(2026, 1, day).getTime(),
          duration: 1800,
          outputKj: 100 + day,
          workEnergyKj: 80 + day,
        })),
      );
      youtube.has('aaaaaaaaaaa', 'First video', 'Quest');
      const screen = new Screen(page);
      async function check(state: string) {
        await test.step(state, async () => {
          expect.soft(await screen.layout(), state).toEqual([]);
          const report = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .analyze();
          expect
            .soft(
              report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
              state,
            )
            .toEqual([]);
        });
      }
      const setup = new RideSetupPage(page);
      const route = '/routes/pyramid-30';
      for (const path of [
        '/riders',
        '/',
        route,
        '/history',
        '/playlist',
        '/missing',
        route + '/ride/scenery',
        route + '/ride/look',
        route + '/ride',
      ]) {
        await screen.open(path);
        await check(path);
        if (path === '/riders') {
          await new RidersPage(page).addRider.click();
          const dialog = new AddRiderDialog(page);
          await expect(dialog.name).toBeFocused();
          await check('add rider');
          await dialog.cancel.click();
        }
        if (path === '/playlist') {
          const playlist = new PlaylistPage(page);
          await playlist.addAddress('https://youtu.be/aaaaaaaaaaa');
          await expect(playlist.titles).toHaveText(['First video']);
          await check('playlist with video');
        }
      }
      await bluetooth.offer();
      await setup.connect.click();
      const connect = new ConnectBikeDialog(page);
      await expect(connect.connect).toBeVisible();
      await check('pair');
      await connect.connect.press('Enter');
      await expect(setup.linkState).toContainText('Connected');
      await expect(connect.dialog).toBeHidden();
      await check('connected');
      await expect(setup.startRide).toBeEnabled();
      await setup.startRide.focus();
      await expect(setup.startRide).toBeFocused();
      await page.keyboard.press('Enter');
      const ride = new RidePage(page);
      await expect(ride.mapDrawn).toBeVisible();
      expect(await ride.labelsAboveReadings()).toBe(true);
      const player = new Player(page);
      await expect(player.frame).toBeVisible();
      await check('ride');
      await player.button('Move player').press('Enter');
      await check('player moved');
      await player.button('Hide player').press('Enter');
      await check('player hidden');
      await bluetooth.disconnect();
      const reconnect = new ReconnectDialog(page);
      await expect(reconnect.dialog).toBeVisible();
      await check('reconnect');
      await bluetooth.reconnect();
      await expect(reconnect.dialog).toBeHidden({ timeout: 15000 });
      await ride.map.press('Enter');
      const map = new FullMapDialog(page);
      await expect(map.close).toBeVisible();
      await check('map');
      await map.close.press('Enter');
      await ride.pause.press('Enter');
      const pause = new PauseDialog(page);
      await expect(pause.resume).toBeFocused();
      await check('pause');
      await pause.disconnect.press('Enter');
      const end = new EndRideDialog(page);
      await expect(end.keepRiding).toBeFocused();
      await check('disconnect');
      await end.keepRiding.press('Enter');
      await expect(pause.resume).toBeFocused();
      await pause.endRide.press('Enter');
      await expect(end.keepRiding).toBeFocused();
      await check('end');
      await end.endRide.press('Enter');
      await new SummaryPage(page).arrived();
      await check('summary');
    },
  );
}
