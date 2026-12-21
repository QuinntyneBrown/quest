import { test, expect } from './fixtures/test';
import { ConnectBikeDialog } from './pages/connect-bike.dialog';
import { RideSetupPage } from './pages/ride-setup.page';

const A1 = [0xf0, 0xa1, 0x00, 0x91];
const A3 = [0xf0, 0xa3, 0x00, 0x93];
const B0 = [0xf0, 0xb0, 0x01, 0x01, 0xa2];

test('@critical connecting the bike shows its name and asks for its resistance range', async ({
  page,
  device,
  bluetooth,
}) => {
  // Given no bike connected
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.open();
  await expect(setup.notConnected).toBeVisible();
  // When the rider chooses Connect and picks the bike
  await setup.connect.click();
  const dialog = new ConnectBikeDialog(page);
  await expect(dialog.heading).toHaveText('Connect your bike');
  await bluetooth.offer('ECH-SPORT-4B21');
  await dialog.connect.click();
  // Then ble is connected and the bike name shows
  await expect(dialog.heading).toHaveText('Connected to ECH-SPORT-4B21');
  await expect(dialog.dialog).toContainText('Resistance 1 to 32. Quest sets it as you ride.');
  await expect(dialog.done).toBeFocused();
  await expect(dialog.dialog).toBeHidden();
  await expect(setup.bikeName).toHaveText('ECH-SPORT-4B21');
  await expect(setup.linkState).toHaveText('Connected');
  // And the start-up exchange was written, the A3 range request among it
  // (keepalives follow for as long as the bike is connected)
  const startUp = (await bluetooth.writes()).filter((frame) => frame[1] !== 0xa0);
  expect(startUp).toEqual([A1, A3, B0]);
  // And the resistance the bike reports is shown
  await bluetooth.d2(12);
  await expect(setup.resistance).toHaveText('12');
});

test('the dialog closes on its own once the bike is connected', async ({
  page,
  device,
  bluetooth,
}) => {
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.open();
  await setup.connect.click();
  const dialog = new ConnectBikeDialog(page);
  await bluetooth.offer();
  await dialog.connect.click();
  await expect(dialog.heading).toHaveText('Connected to Echelon');
  await expect(dialog.dialog).toBeHidden();
  await expect(setup.linkState).toHaveText('Connected');
});

test('cancelling the picker says no bike was connected and still offers Connect', async ({
  page,
  device,
  bluetooth,
}) => {
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.open();
  await setup.connect.click();
  const dialog = new ConnectBikeDialog(page);
  // Given the picker is open, when the rider cancels
  await bluetooth.cancelPicker();
  await dialog.connect.click();
  // Then it says no bike was connected, and Connect is still offered
  await expect(dialog.notice).toContainText('No bike connected');
  await expect(dialog.notice).toContainText('You closed the list before picking a bike.');
  await expect(dialog.tryAgain).toBeVisible();
  await dialog.notNow.click();
  await expect(setup.notConnected).toBeVisible();
  await expect(setup.connect).toBeVisible();
  expect(await bluetooth.writes()).toEqual([]);
  // And trying again connects
  await setup.connect.click();
  await bluetooth.offer();
  await dialog.connect.click();
  await expect(dialog.heading).toHaveText('Connected to Echelon');
});

test('a bike that cannot be reached says so and offers to try again', async ({
  page,
  device,
  bluetooth,
}) => {
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.open();
  await setup.connect.click();
  const dialog = new ConnectBikeDialog(page);
  await bluetooth.offer();
  await bluetooth.outOfRange();
  await dialog.connect.click();
  await expect(dialog.notice).toContainText("Couldn't connect to the bike.");
  await bluetooth.reconnect();
  await bluetooth.offer();
  await dialog.tryAgain.click();
  await expect(dialog.heading).toHaveText('Connected to Echelon');
});

test('a bike name that holds markup is shown as text', async ({ page, device, bluetooth }) => {
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.open();
  await setup.connect.click();
  const dialog = new ConnectBikeDialog(page);
  // Given a bike named <b>x</b>, when it connects
  await bluetooth.offer('<b>x</b>');
  await dialog.connect.click();
  // Then the name is literal text, in the dialog and on the page
  await expect(dialog.heading).toHaveText('Connected to <b>x</b>');
  await expect(dialog.markupInHeading).toHaveCount(0);
  await expect(dialog.dialog).toBeHidden();
  await expect(setup.bikeName).toHaveText('<b>x</b>');
  await expect(setup.markupFromBikeName).toHaveCount(0);
});

test('with ?simulate the simulated bike connects, with no Bluetooth call', async ({
  page,
  device,
}) => {
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.openSimulated();
  await setup.connect.click();
  const dialog = new ConnectBikeDialog(page);
  await dialog.connect.click();
  await expect(dialog.heading).toHaveText('Connected to Simulated bike');
  await expect(dialog.dialog).toBeHidden();
  await expect(setup.bikeName).toHaveText('Simulated bike');
  await expect(setup.resistance).toHaveText('1');
});

test.describe('a browser without Web Bluetooth', () => {
  test.use({ webBluetooth: false });
  test('ride setup says riding needs Chrome or Edge and offers no Connect', async ({
    page,
    device,
  }) => {
    await device.quinn();
    const setup = new RideSetupPage(page);
    await setup.open();
    await expect(setup.heading).toBeVisible();
    await expect(page.getByRole('region', { name: 'Bike' })).toContainText(
      'Quest needs Chrome or Edge to connect to your bike. Open Quest in one of them to ride.',
    );
    await expect(setup.connect).toHaveCount(0);
  });
});

// Traces to: L2-001 AC5
test('a bike advertising only its ECH name can connect and report its range', async ({
  page,
  device,
  bluetooth,
}) => {
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.open();
  await setup.connect.click();
  await bluetooth.offerByName('ECHEX-3-123456');
  await bluetooth.reportsRange(1, 24);
  const dialog = new ConnectBikeDialog(page);
  await dialog.connect.click();
  await expect(dialog.heading).toHaveText('Connected to ECHEX-3-123456');
  await expect(dialog.dialog).toContainText('Resistance 1 to 24');
});

test('L2-039 Disconnect releases the setup bike and permits a new connection', async ({
  page,
  device,
  bluetooth,
}) => {
  await device.quinn();
  const setup = new RideSetupPage(page);
  await setup.open();
  await bluetooth.offer();
  await setup.connectBike();
  await expect(setup.disconnect).toBeVisible({ timeout: 2000 });
  await setup.disconnect.click();
  await expect(setup.startRide).toBeDisabled();
  await expect.poll(async () => (await bluetooth.held()).connected).toBe(false);
  await bluetooth.offer();
  await setup.connectBike();
  await expect(setup.linkState).toHaveText('Connected');
});
