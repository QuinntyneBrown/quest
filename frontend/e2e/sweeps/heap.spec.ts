import { test, expect } from '../fixtures/test';
import { RidePage } from '../pages/ride.page';
import { RideSetupPage } from '../pages/ride-setup.page';
import { PauseDialog } from '../pages/pause.dialog';
import { EndRideDialog } from '../pages/end-ride.dialog';
import { SummaryPage } from '../pages/summary.page';

test.use({ launchOptions: { args: [] } });
// L2-019. Compare retained heap after warm-up in one document.
test('leaving six rides releases the scene and player', async ({
  device,
  page,
  bluetooth,
  youtube,
}) => {
  test.setTimeout(240000);
  await device.quinn();
  await device.setPlaylist('Quinn', [{ id: 'aaaaaaaaaaa', title: 'First', channel: 'Quest' }]);
  const session = await page.context().newCDPSession(page);
  try {
    const setup = new RideSetupPage(page),
      ride = new RidePage(page),
      summary = new SummaryPage(page);
    await setup.openFor('pyramid-30');
    const heap: number[] = [];
    for (let i = 0; i < 6; i++) {
      await bluetooth.offer();
      await expect(setup.heading).toBeVisible();
      if (await setup.connect.isVisible()) await setup.connectBike();
      await setup.startRide.click();
      await expect(ride.sceneCanvas).toBeVisible({ timeout: 20000 });
      await expect.poll(() => youtube.embeds.length).toBe(i + 1);
      await ride.pause.click();
      await new PauseDialog(page).endRide.click();
      await new EndRideDialog(page).endRide.click();
      await summary.arrived();
      await summary.rideAgain.click();
      await expect(setup.heading).toBeVisible();
      await session.send('HeapProfiler.collectGarbage');
      heap.push((await session.send('Runtime.getHeapUsage')).usedSize);
    }
    console.log('Retained bytes after each ride', heap);
    expect(heap[5] - heap[1], JSON.stringify(heap)).toBeLessThan(5 * 1024 * 1024);
  } finally {
    await session.detach();
  }
});
