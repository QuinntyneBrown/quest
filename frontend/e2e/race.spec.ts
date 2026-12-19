import type { Page } from '@playwright/test';
import type { Device } from './fixtures/device';
import type { FakeBluetooth } from './fixtures/fake-bluetooth';
import { test, expect } from './fixtures/test';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

/**
 * Pyramid 30 opens with a 5-minute warm-up, then 60 s of work, 60 s of recovery and 120 s of
 * work. The rider at cadence 86 and resistance 12 makes 183.4 W: 11.004 kJ in the first work
 * segment.
 */
const startRide = async (
  page: Page,
  device: Device,
  bluetooth: FakeBluetooth,
  best: { rider: number; watts: number }[],
) => {
  await page.clock.install();
  await device.riders(['Quinn', 'Maya'], 'Quinn');
  for (const [index, ride] of best.entries())
    await device.addSteadyRide({ ...ride, routeId: 'pyramid-30', id: 'best-' + index });
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  await bluetooth.d1(86);
  await bluetooth.d2(12);
  const ride = new RidePage(page);
  // The best is read from the device as the ride starts; time is held, so the screen is
  // redrawn until the race shows.
  await ride.redrawUntil(() => ride.race.isVisible());
  return ride;
};

test('@critical pedalling harder than the best says ahead, and by how many kJ', async ({
  page,
  device,
  bluetooth,
}) => {
  // Given a best ridden at a steady 150 W, and the rider at 183.4 W
  const ride = await startRide(page, device, bluetooth, [{ rider: 1, watts: 150 }]);
  // Before any work is done the two are level
  await ride.pass(300);
  await ride.redraw();
  await expect(ride.raceWords).toHaveText('Level with your best');
  // When the first work segment has been ridden: 11.0 kJ against the best's 9.0 kJ
  await ride.pass(60);
  await ride.redraw();
  // Then the screen says ahead, by words, an icon and the gap
  await expect(ride.raceWords).toHaveText('Ahead of your best');
  await expect(ride.raceDelta).toHaveText('+2.0 kJ');
  await expect(ride.raceIcon).toHaveAttribute('data-icon', 'trending-up');
  await expect(ride.race).toHaveAttribute('data-race', 'ahead');
});

test('pedalling softer than the best says behind, and by how many kJ', async ({
  page,
  device,
  bluetooth,
}) => {
  // Given a best ridden at a steady 250 W: 15.0 kJ in the first work segment
  const ride = await startRide(page, device, bluetooth, [{ rider: 1, watts: 250 }]);
  await ride.pass(360);
  await ride.redraw();
  await expect(ride.raceWords).toHaveText('Behind your best');
  await expect(ride.raceDelta).toHaveText('−4.0 kJ');
  await expect(ride.raceIcon).toHaveAttribute('data-icon', 'trending-down');
  await expect(ride.race).toHaveAttribute('data-race', 'behind');
});

test('the gap holds still through a recovery, and the screen says so', async ({
  page,
  device,
  bluetooth,
}) => {
  const ride = await startRide(page, device, bluetooth, [{ rider: 1, watts: 150 }]);
  await ride.pass(360);
  await ride.redraw();
  await expect(ride.raceDelta).toHaveText('+2.0 kJ');
  // Given a recovery segment, when time passes, even pedalling hard
  await bluetooth.d1(120);
  await ride.pass(30);
  await ride.redraw();
  // Then the gap does not change
  await expect(ride.kind).toHaveText('Recovery');
  await expect(ride.raceDelta).toHaveText('+2.0 kJ');
  await expect(ride.raceHold).toHaveText('Held still until the next Work segment.');
  await ride.pass(29);
  await ride.redraw();
  await expect(ride.raceDelta).toHaveText('+2.0 kJ');
  // And it moves again in the next work segment
  await ride.pass(11);
  await ride.redraw();
  await expect(ride.kind).toHaveText('Work');
  await expect(ride.raceDelta).not.toHaveText('+2.0 kJ');
  await expect(ride.raceHold).toHaveCount(0);
});

test('falling behind is announced once, and going ahead again once more', async ({
  page,
  device,
  bluetooth,
}) => {
  // Given a best at a steady 150 W and the rider ahead after the first work segment
  const ride = await startRide(page, device, bluetooth, [{ rider: 1, watts: 150 }]);
  await ride.pass(300);
  await ride.redraw();
  await ride.watchRaceAnnouncements();
  await ride.pass(120);
  await ride.redraw();
  await expect(ride.raceWords).toHaveText('Ahead of your best');
  // When the rider stops pedalling through the next work segment and the best pulls away
  await bluetooth.d1(0);
  await ride.pass(60);
  await ride.redraw();
  // Then the screen says behind, and it is announced
  await expect(ride.raceWords).toHaveText('Behind your best');
  await expect(ride.raceAnnouncement).toHaveText('Behind your best');
  await expect(ride.raceAnnouncement).toHaveAttribute('aria-live', 'polite');
  // And staying behind says nothing more
  await ride.pass(30);
  await ride.redraw();
  expect(await ride.raceAnnouncements()).toEqual(['Ahead of your best', 'Behind your best']);
});

test('with no best the screen shows the work energy so far', async ({
  page,
  device,
  bluetooth,
}) => {
  // Given a route Quinn has no best on, though Maya has
  const ride = await startRide(page, device, bluetooth, [{ rider: 2, watts: 250 }]);
  await ride.pass(360);
  await ride.redraw();
  // Then the work energy so far shows instead of a comparison
  await expect(ride.raceWords).toHaveText('Work energy');
  await expect(ride.raceDelta).toHaveText('11.0 kJ');
  await expect(ride.raceHold).toHaveText('Set your first best on Pyramid 30: finish the route.');
  await expect(ride.race).toHaveAttribute('data-race', 'none');
});
