import { test, expect } from '../fixtures/test';
import { RidePage } from '../pages/ride.page';
import { RideSetupPage } from '../pages/ride-setup.page';

/**
 * L2-021 AC1: on a simulated low-power tablet (Chrome at 1194 × 834 with its CPU throttled 4
 * times) a 5-minute ride in any scenery has a median frame time of at most 16.7 ms, and at
 * least 99% of its frames take at most 33 ms.
 *
 * Run only when a person asks, as AGENTS.md says of performance and heap checks:
 *
 *     QUEST_PERF=1 npx playwright test perf --headed
 *
 * `--headed` matters: a headless browser draws in software, which measures the test machine's
 * CPU and not a GPU. `QUEST_PERF_SCENERY` names one scenery, or `all` (the default is
 * `lakeside`); `QUEST_PERF_SECONDS` shortens the ride, to try the spec out.
 */
const SECONDS = Number(process.env['QUEST_PERF_SECONDS'] ?? 300);
const ALL = ['lakeside', 'alpine', 'coast', 'canyon', 'forest', 'city'];
const asked = process.env['QUEST_PERF_SCENERY'] ?? 'lakeside';
const sceneries = asked === 'all' ? ALL : [asked];

test.use({ launchOptions: { args: [] }, viewport: { width: 1194, height: 834 } });

for (const sceneryId of sceneries) {
  test(`a ${SECONDS}-second ride in ${sceneryId} keeps its frames on time`, async ({
    page,
    device,
    bluetooth,
  }) => {
    test.setTimeout((SECONDS + 120) * 1000);
    await device.riders([{ name: 'Quinn', sceneryId }], 'Quinn');
    const setup = new RideSetupPage(page);
    await setup.openFor('long-climb-45');
    await bluetooth.offer();
    await setup.connectBike();
    await setup.startRide.click();
    const ride = new RidePage(page);
    await expect(ride.sceneCanvas).toBeVisible({ timeout: 30_000 });
    await bluetooth.d1(90);
    await bluetooth.d2(12);

    // The simulated low-power tablet: the CPU throttled 4 times, once the scene has started.
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });

    // Every frame's time, from one repaint to the next, for the length of the ride.
    const frames = await page.evaluate(
      (forMs) =>
        new Promise<number[]>((resolve) => {
          const times: number[] = [];
          const started = performance.now();
          let last = started;
          const tick = (now: number) => {
            times.push(now - last);
            last = now;
            if (now - started < forMs) requestAnimationFrame(tick);
            else resolve(times.slice(1));
          };
          requestAnimationFrame(tick);
        }),
      SECONDS * 1000,
    );
    await session.send('Emulation.setCPUThrottlingRate', { rate: 1 });

    const sorted = [...frames].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const onTime = frames.filter((ms) => ms <= 33).length / frames.length;
    const tier = await ride.scene3d.getAttribute('data-quality');
    const backend = await ride.scene3d.getAttribute('data-backend');
    console.log(
      `${sceneryId}: ${frames.length} frames, median ${median.toFixed(1)} ms, ` +
        `${(onTime * 100).toFixed(1)}% within 33 ms, quality tier ${tier}, backend ${backend}`,
    );
    expect(median, 'median frame time, ms').toBeLessThanOrEqual(16.7);
    expect(onTime, 'share of frames within 33 ms').toBeGreaterThanOrEqual(0.99);
  });
}
