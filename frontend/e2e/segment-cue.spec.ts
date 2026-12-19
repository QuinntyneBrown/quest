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

test('@critical each segment start is cued with its kind and its target resistance', async ({
  page,
}) => {
  const ride = new RidePage(page);
  // The ride starts with its warm-up, cued by name
  await expect(ride.cueWord).toHaveText('Warm-up');
  await expect(ride.cueTarget).toHaveText('Target resistance 10');
  // Given a ride, when a work segment starts
  await ride.pass(300);
  await ride.redraw();
  // Then "Work" shows with the new target
  await expect(ride.cueWord).toHaveText('Work');
  await expect(ride.cueTarget).toHaveText('Target resistance 20');
  // And when recovery starts "Recover" shows
  await ride.pass(60);
  await ride.redraw();
  await expect(ride.cueWord).toHaveText('Recover');
  await expect(ride.cueTarget).toHaveText('Target resistance 12');
  // And the cool-down gets the same cue with its own name
  await ride.pass(1140);
  await ride.redraw();
  await expect(ride.cueWord).toHaveText('Cool-down');
});

test('the cue leaves the scene after 2 seconds', async ({ page }) => {
  const ride = new RidePage(page);
  await ride.pass(300);
  await ride.redraw();
  // Given the cue
  await expect(ride.cue).toBeVisible();
  await ride.pass(1);
  await ride.redraw();
  await expect(ride.cue).toBeVisible();
  // When 2 s pass
  await ride.pass(1);
  await ride.redraw();
  // Then it no longer covers the scene, and the segment panel carries the segment
  await expect(ride.cue).toHaveCount(0);
  await expect(ride.kind).toHaveText('Work');
});

test('a segment start is announced once, and the cue never covers the target resistance', async ({
  page,
}) => {
  const ride = new RidePage(page);
  // Given a segment starts
  await ride.pass(300);
  await ride.redraw();
  // Then it is announced once: by the announcer, the cue itself being decoration
  await expect(ride.cueAnnouncement).toHaveText('Work. Target resistance 20.');
  await expect(ride.cueAnnouncement).toHaveAttribute('aria-live', 'polite');
  expect(await ride.cueIsDecoration()).toBe(true);
  // And it never covers the target resistance
  expect(await ride.cueCoversResistance()).toBe(false);
  // And the announcement is not repeated once the cue has settled
  await ride.pass(2);
  await ride.redraw();
  await expect(ride.cueAnnouncement).toHaveText('');
});

test('the cue pulses', async ({ page }) => {
  const ride = new RidePage(page);
  await ride.pass(300);
  await ride.redraw();
  expect(await ride.cueAnimation()).toContain('pulse');
});

test.describe('under reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('the cue fades rather than pulses', async ({ page }) => {
    const ride = new RidePage(page);
    await ride.pass(300);
    await ride.redraw();
    await expect(ride.cueWord).toHaveText('Work');
    const animation = await ride.cueAnimation();
    expect(animation).toContain('fade');
    expect(animation).not.toContain('pulse');
  });
});

test.describe('on a phone in portrait', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('the cue does not cover the target resistance', async ({ page }) => {
    const ride = new RidePage(page);
    await ride.pass(300);
    await ride.redraw();
    await expect(ride.cue).toBeVisible();
    expect(await ride.cueCoversResistance()).toBe(false);
    expect(await ride.scrollsSideways()).toBe(false);
  });
});
