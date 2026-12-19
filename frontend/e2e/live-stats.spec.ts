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

test('@critical the ride screen shows the power estimated from cadence and resistance', async ({
  page,
  bluetooth,
}) => {
  const ride = new RidePage(page);
  // Before the bike has reported anything there is no power to show
  await expect(ride.stat('Power')).toHaveText('0 W');
  await expect(ride.stat('Output')).toHaveText('0.0 kJ');
  // Given the bike at cadence 86 and resistance 12
  await bluetooth.d1(86);
  await bluetooth.d2(12);
  await ride.redraw();
  // When the ride screen shows power, then it reads 183 W
  await expect(ride.stat('Power')).toHaveText('183 W');
  await expect(ride.stat('Cadence')).toHaveText('86 rpm');
  // And the output is that power summed over the seconds ridden: 183.4 W for 10 s
  await ride.pass(10);
  await ride.redraw();
  await expect(ride.stat('Output')).toHaveText('1.8 kJ');
  // And the rider who stops pedalling makes no power
  await bluetooth.d1(0);
  await ride.redraw();
  await expect(ride.stat('Power')).toHaveText('0 W');
  await ride.pass(10);
  await ride.redraw();
  await expect(ride.stat('Output')).toHaveText('1.8 kJ');
});

test.describe('on a phone in portrait', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the live stats fit', async ({ page }) => {
    const ride = new RidePage(page);
    await expect(ride.stat('Power')).toBeVisible();
    await expect(ride.stat('Output')).toBeVisible();
    expect(await ride.scrollsSideways()).toBe(false);
  });
});
