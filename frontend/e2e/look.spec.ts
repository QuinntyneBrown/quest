import type { Page } from '@playwright/test';
import type { FakeBluetooth } from './fixtures/fake-bluetooth';
import { test, expect } from './fixtures/test';
import { LookPage } from './pages/look.page';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';
import { RidersPage } from './pages/riders.page';
import { SummaryPage } from './pages/summary.page';

const LOOKS = [
  'Tall, muscular, red helmet, charcoal kit',
  'Tall, slim, green helmet, white kit',
  'Short, muscular, yellow helmet, blue kit',
  'Short, slim, white helmet, orange kit',
  'Tall, slim, blue helmet, lime kit',
  'Short, muscular, black helmet, pink kit',
  'Tall, muscular, orange helmet, teal kit',
  'Short, slim, purple helmet, slate kit',
];

test.beforeEach(async ({ device }) => {
  await device.riders(['Quinn', 'Maya'], 'Quinn');
});

/** Rides the whole of the route ride setup is open on, to its summary. */
const rideToTheEnd = async (page: Page, bluetooth: FakeBluetooth, setup: RideSetupPage) => {
  await bluetooth.offer();
  await setup.startRideOnBike();
  await bluetooth.d1(86);
  await bluetooth.d2(12);
  const ride = new RidePage(page);
  await ride.pass(1200);
  await ride.redraw();
  await ride.freeTime();
  const summary = new SummaryPage(page);
  await summary.arrived();
  await summary.heading.waitFor();
  return summary;
};

test('@critical the look page offers eight looks that differ, each named in words', async ({
  page,
}) => {
  // Given the look list
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await setup.changeLook.click();
  const look = new LookPage(page);
  await expect(look.heading).toBeVisible();
  await expect(look.lede).toHaveText(
    'How your rider looks on screen. It never changes the ride: the resistance, power and bests are the same for every look.',
  );
  // Then each look has a text name for screen readers, and the same words under its figure
  await expect(look.options).toHaveCount(8);
  expect(await look.names()).toEqual(LOOKS);
  await expect(look.texts).toHaveText(LOOKS);
  // And each differs from the others: no two figures are drawn the same
  const figures = await look.figures();
  expect(new Set(figures).size).toBe(8);
  expect(await look.figuresAreDecoration()).toBe(true);
  // A rider who has never chosen has the first
  await expect(look.option(LOOKS[0])).toBeChecked();
});

test('a chosen look is kept for that rider when Quest reopens', async ({ page, device }) => {
  const setup = new RideSetupPage(page);
  const look = new LookPage(page);
  await setup.openFor('pyramid-30');
  await expect(setup.lookName).toHaveText(LOOKS[0]);
  const before = await setup.lookFigure.innerHTML();
  // Given a chosen look
  await setup.changeLook.click();
  await look.card(LOOKS[3]).click();
  await expect(look.option(LOOKS[3])).toBeChecked();
  await expect(look.status).toHaveText('Short, slim, white helmet, orange kit. Saved for Quinn.');
  await look.done.click();
  await expect(setup.lookName).toHaveText(LOOKS[3]);
  expect(await setup.lookFigure.innerHTML()).not.toBe(before);
  // When Quest reopens
  await setup.closeQuest();
  await setup.openFor('long-climb-45');
  // Then that rider's look is kept
  await expect(setup.lookName).toHaveText(LOOKS[3]);
  expect((await device.stored()).riders.map((rider) => rider.lookId)).toEqual([
    'short-slim-white',
    null,
  ]);
  // And the rider's portrait carries its helmet, where the other rider's keeps the first look's
  const riders = new RidersPage(page);
  await riders.open();
  expect(await riders.helmetColour('Quinn')).toBe('rgb(245, 245, 242)');
  expect(await riders.helmetColour('Maya')).toBe('rgb(229, 50, 43)');
  // And by keyboard the arrow keys move between looks
  await look.open();
  await look.option(LOOKS[3]).focus();
  await page.keyboard.press('ArrowRight');
  await expect(look.option(LOOKS[4])).toBeChecked();
  await expect(look.status).toHaveText('Tall, slim, blue helmet, lime kit. Saved for Quinn.');
});

test('two looks on the same route have the same targets and work energy', async ({
  page,
  device,
  bluetooth,
}) => {
  // Two whole rides: more than the usual limit allows on a busy machine.
  test.setTimeout(60_000);
  await page.clock.install();
  const setup = new RideSetupPage(page);
  const look = new LookPage(page);
  // Given the route ridden with the first look
  await setup.openFor('tabata-ladder-20');
  const summary = await rideToTheEnd(page, bluetooth, setup);
  const firstTargets = await bluetooth.targets();
  // And again with another
  await summary.rideAgain.click();
  await setup.changeLook.click();
  await look.card(LOOKS[5]).click();
  await expect(look.status).toContainText('Saved for Quinn');
  await look.done.click();
  await expect(setup.lookName).toHaveText(LOOKS[5]);
  await rideToTheEnd(page, bluetooth, setup);
  const bothTargets = await bluetooth.targets();
  // Then the target resistance and the work energy are the same
  expect(firstTargets.length).toBeGreaterThan(10);
  expect(bothTargets.slice(firstTargets.length)).toEqual(firstTargets);
  const [one, two] = await device.rides();
  expect(two.summary?.workEnergyKj).toBe(one.summary?.workEnergyKj);
  expect(two.summary?.outputKj).toBe(one.summary?.outputKj);
  expect(one.summary?.workEnergyKj).toBeGreaterThan(0);
  expect(one.summary?.duration).toBe(1200);
});
