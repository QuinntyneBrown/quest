import { test, expect } from './fixtures/test';
import { HomePage } from './pages/home.page';
test('picker, writes, notifications and dropped links', async ({ page, bluetooth }) => {
  await new HomePage(page).open();
  await bluetooth.cancelPicker();
  expect(
    await page.evaluate(() => window.fakeBike.requestDevice().catch((error) => error.name)),
  ).toBe('NotFoundError');
  await bluetooth.offer();
  await page.evaluate(async () => {
    const device = await window.fakeBike.requestDevice();
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService('0bf669f1-45f2-11e7-9598-0800200c9a66');
    const write = await service.getCharacteristic('0bf669f2-45f2-11e7-9598-0800200c9a66');
    await write.writeValueWithResponse(Uint8Array.of(240, 161, 0, 145));
    const notify = await service.getCharacteristic('0bf669f4-45f2-11e7-9598-0800200c9a66');
    notify.addEventListener('characteristicvaluechanged', () =>
      console.log([...new Uint8Array(notify.value.buffer)].join(' ')),
    );
    device.addEventListener('gattserverdisconnected', () => console.log('dropped'));
    await notify.startNotifications();
  });
  expect(await bluetooth.writes()).toEqual([[240, 161, 0, 145]]);
  const messages: string[] = [];
  page.on('console', (msg) => messages.push(msg.text()));
  await bluetooth.d1(80, 5);
  await bluetooth.d2(12);
  await bluetooth.disconnect();
  await bluetooth.reconnect();
  expect(messages).toEqual(['240 209 9 0 5 0 0 0 0 0 80 0 31', '240 210 1 12 207', 'dropped']);
});
