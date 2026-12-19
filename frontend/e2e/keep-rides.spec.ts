import { test, expect } from './fixtures/test';
import { AppHeader } from './pages/app-header';
import { HomePage } from './pages/home.page';
import { RidePage } from './pages/ride.page';
import { RideSetupPage } from './pages/ride-setup.page';

test.beforeEach(async ({ page, device, bluetooth }) => {
  await page.clock.install();
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.openFor('pyramid-30');
  await bluetooth.offer();
  await setup.startRideOnBike();
  await bluetooth.d1(86);
  await bluetooth.d2(12);
});

test('@critical a ride cut short by a reload is kept, with its samples, as ended early', async ({
  page,
  device,
}) => {
  const ride = new RidePage(page);
  // Given a ride in progress
  await ride.pass(12);
  await ride.freeTime();
  await expect.poll(async () => (await device.rides())[0]?.samples).toBeGreaterThanOrEqual(12);
  const ridden = (await device.rides())[0].samples;
  // When the page reloads
  await page.reload();
  // Then the ride appears as ended early, with its samples
  const header = new AppHeader(page);
  await expect(header.recoveredRideNotice).toContainText('Your last ride was cut short');
  await expect(header.recoveredRideNotice).toContainText('ended early');
  const [record] = await device.rides();
  expect(record.status).toBe('closed');
  // Time ran on between that look and the reload, so a second more may have been ridden:
  // nothing seen before the reload is lost, and the ride is as long as its samples.
  expect(record.samples).toBeGreaterThanOrEqual(ridden);
  expect(record.summary).toMatchObject({ duration: record.samples, endedEarly: true });
  expect(record.summary?.averagePower).toBeCloseTo(183.4, 6);
  // And the rider is back at ride setup, with the notice to dismiss
  await expect(new RideSetupPage(page).heading).toBeVisible();
  await header.dismissNotice.click();
  await expect(header.recoveredRideNotice).toHaveCount(0);
  // And it is not recovered, or announced, a second time
  await page.reload();
  await expect(new RideSetupPage(page).heading).toBeVisible();
  await expect(header.recoveredRideNotice).toHaveCount(0);
  expect(await device.rides()).toHaveLength(1);
});

test('a ride that ends with no network is on the device when Quest is opened again', async ({
  page,
  context,
  device,
}) => {
  const ride = new RidePage(page);
  // Given the browser offline
  await context.setOffline(true);
  // When a ride ends
  await ride.pass(1800);
  await ride.redraw();
  await expect(ride.rideComplete).toBeVisible();
  await ride.freeTime();
  await expect
    .poll(async () => (await device.rides())[0]?.status, { timeout: 15_000 })
    .toBe('closed');
  // Then it is listed after Quest is closed and opened again
  await context.setOffline(false);
  await new HomePage(page).open();
  await expect(new HomePage(page).heading).toBeVisible();
  const rides = await device.rides();
  expect(rides).toHaveLength(1);
  expect(rides[0]).toMatchObject({ routeId: 'pyramid-30', status: 'closed', samples: 1800 });
  expect(rides[0].summary).toMatchObject({ duration: 1800, endedEarly: false });
  await expect(new AppHeader(page).recoveredRideNotice).toHaveCount(0);
});

test('recording and saving a ride sends nothing over the network', async ({ page, device }) => {
  const sent: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    // Anything that leaves the app's own origin, or carries a body, could carry ride data.
    if (url.hostname !== 'localhost' || request.method() !== 'GET' || request.postData())
      sent.push(`${request.method()} ${request.url()}`);
  });
  const ride = new RidePage(page);
  // Given a ride recorded
  await ride.pass(1800);
  await ride.redraw();
  await expect(ride.rideComplete).toBeVisible();
  await ride.freeTime();
  // and saved
  await expect
    .poll(async () => (await device.rides())[0]?.status, { timeout: 15_000 })
    .toBe('closed');
  // Then no request carried ride data off localhost
  expect(sent).toEqual([]);
});
