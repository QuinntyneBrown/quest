import type { Page } from '@playwright/test';
export class Player {
  constructor(private page: Page) {}
  get frame() {
    return this.page.locator('iframe[title="YouTube video"]');
  }
  get title() {
    return this.page.locator('.pip__title');
  }
  button(name: string) {
    return this.page.getByRole('button', { name, exact: true });
  }
  get offline() {
    return this.page.getByText('Videos need a network. Your ride goes on.');
  }
  // Focusing the player can scroll the viewport. Compare the same document positions.
  documentTop() {
    return this.frame.evaluate((node) => node.getBoundingClientRect().top + scrollY);
  }
  async dragDown() {
    const grip = this.page.locator('.pip__grip');
    await grip.waitFor({ timeout: 3000 });
    const box = await grip.boundingBox();
    if (!box) throw new Error('No player grip');
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await this.page.mouse.move(x, y);
    await this.page.mouse.down();
    await this.page.mouse.move(x, y + 150, { steps: 8 });
    await this.page.mouse.up();
  }
  async finish() {
    await this.frame
      .contentFrame()
      .locator('html[data-command="playVideo"]')
      .evaluate(() => parent.postMessage(JSON.stringify({ event: 'onStateChange', info: 0 }), '*'));
  }
}
