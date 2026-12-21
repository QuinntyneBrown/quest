import { test, expect } from './fixtures/test';
import { EndRideDialog } from './pages/end-ride.dialog';
import { PauseDialog } from './pages/pause.dialog';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

test.beforeEach(async ({ page, device, bluetooth }) => {
  await page.clock.install();
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  // The bike at cadence 86 and resistance 12: 183.4 W by the power model
  await bluetooth.d1(86);
  await bluetooth.d2(12);
});

test('@critical a ride that is ended is kept on the device with what it came to', async ({
  page,
  device,
}) => {
  const ride = new RidePage(page);
  const started = await page.evaluate(() => Date.now());
  // Given a ride run for 30 seconds, with the intensity raised on the way
  await ride.pass(20);
  await ride.raiseIntensity.click();
  await ride.pass(10);
  // When it ends
  await ride.pause.click();
  await ride.freeTime();
  await new PauseDialog(page).endRide.click();
  await new EndRideDialog(page).endRide.click();
  await expect(ride.rideEndedEarly).toBeVisible();
  // Then its record holds the route, the scenery, the start time, the duration, the laps, the
  // average and maximum power and cadence, the output in kJ and whether it ended early
  await expect.poll(async () => (await device.rides())[0]?.status).toBe('closed');
  const [record] = await device.rides();
  expect(record).toMatchObject({
    riderId: 'rider-1',
    routeId: 'pyramid-30',
    sceneryId: 'lakeside',
  });
  expect(Math.abs(record.startedAt - started)).toBeLessThan(2000);
  expect(record.summary).toMatchObject({
    duration: 30,
    lapsFinished: 0,
    maxCadence: 86,
    endedEarly: true,
    intensity: [{ second: 20, level: 6 }],
  });
  expect(record.summary?.averagePower).toBeCloseTo(183.4, 6);
  expect(record.summary?.maxPower).toBeCloseTo(183.4, 6);
  expect(record.summary?.averageCadence).toBeCloseTo(86, 6);
  expect(record.summary?.outputKj).toBeCloseTo(5.502, 6);
  // All of it was warm-up, so none of it is work energy
  expect(record.summary?.workEnergyKj).toBe(0);
  // And one sample was kept for each second
  expect(record.samples).toBe(30);
});

test('a ride ridden to the end is kept as finished, with its laps and its work energy', async ({
  page,
  device,
}) => {
  const ride = new RidePage(page);
  await ride.pass(1800);
  await ride.redraw();
  await expect(ride.rideComplete).toBeVisible();
  await ride.freeTime();
  await expect
    .poll(async () => (await device.rides())[0]?.status, { timeout: 15_000 })
    .toBe('closed');
  const [record] = await device.rides();
  expect(record.summary).toMatchObject({ duration: 1800, lapsFinished: 3, endedEarly: false });
  expect(record.samples).toBe(1800);
  // Pyramid 30 has 720 seconds of work; at a steady 183.4 W that is 132.048 kJ of the 330.12 kJ
  expect(record.summary?.workEnergyKj).toBeCloseTo(132.048, 3);
  expect(record.summary?.outputKj).toBeCloseTo(330.12, 3);
});

test('a ride still under way is on the device as open, second by second', async ({
  page,
  device,
}) => {
  const ride = new RidePage(page);
  await ride.pass(12);
  await ride.freeTime();
  await expect.poll(async () => (await device.rides())[0]?.samples).toBeGreaterThanOrEqual(12);
  const [record] = await device.rides();
  expect(record.status).toBe('open');
  expect(record.summary).toBeNull();
});

test('L2-039 Disconnect from Paused asks first and keeps the early result', async ({
  page,
  device,
  bluetooth,
}) => {
  await page.setViewportSize({ width: 960, height: 540 });
  const ride = new RidePage(page);
  const pause = new PauseDialog(page);
  const end = new EndRideDialog(page);
  await ride.pass(30);
  await ride.pause.click();
  await ride.freeTime();
  await expect(pause.disconnect).toBeInViewport({ ratio: 1, timeout: 2000 });
  await pause.disconnect.click();
  await expect(end.disconnectDialog).toBeVisible();
  await end.keepRiding.click();
  await expect(pause.resume).toBeFocused();
  expect((await bluetooth.held()).connected).toBe(true);
  await pause.disconnect.click();
  await end.disconnect.click();
  await expect.poll(async () => (await bluetooth.held()).connected).toBe(false);
  expect((await bluetooth.targets()).at(-1)).toBe(1);
  await expect
    .poll(async () => (await device.rides())[0]?.summary)
    .toMatchObject({ duration: 30, endedEarly: true });
});
