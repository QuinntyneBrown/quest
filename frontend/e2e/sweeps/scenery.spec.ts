import { test, expect } from '../fixtures/test';
import { RideSetupPage } from '../pages/ride-setup.page';
import { RidePage } from '../pages/ride.page';

test.use({
  launchOptions: { args: [] },
  viewport: { width: 1194, height: 834 },
  reducedMotion: 'reduce',
});
for (const sceneryId of ['lakeside', 'alpine', 'coast', 'canyon', 'forest', 'city']) {
  test('rider view in ' + sceneryId, async ({ page, device, bluetooth }, info) => {
    await device.riders([{ name: 'Quinn', sceneryId, lookId: 'tall-muscular-red' }], 'Quinn');
    const setup = new RideSetupPage(page);
    await setup.openFor('pyramid-30');
    await bluetooth.offer();
    await setup.connectBike();
    await setup.startRide.click();
    const ride = new RidePage(page);
    await expect(ride.sceneCanvas).toBeVisible({ timeout: 20000 });
    await expect(ride.mapDrawn).toBeVisible();
    await expect(ride.cue).toBeHidden();
    const frame = await page.screenshot({ path: info.outputPath(sceneryId + '.png') });
    if (sceneryId === 'lakeside') {
      // At rest the lake leaves open sky above the right bank and bare path beside the wheel.
      const [sky, asphalt] = await page.evaluate(async (png) => {
        const bitmap = await createImageBitmap(
          new Blob([Uint8Array.from(atob(png), (c) => c.charCodeAt(0))]),
        );
        const ctx = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;
        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();
        function spread(x: number, y: number) {
          const pixels = ctx.getImageData(x, y, 100, 48).data;
          const values = Array.from({ length: 1200 }, (_, i) => pixels[i * 16 + 1]).sort(
            (a, b) => a - b,
          );
          return values[1140] - values[60];
        }
        return [spread(880, 180), spread(660, 650)];
      }, frame.toString('base64'));
      expect.soft(sky).toBeGreaterThan(3);
      expect(asphalt).toBeGreaterThan(12);
    }
  });
}
