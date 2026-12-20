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
  async finish() {
    await this.frame
      .contentFrame()
      .locator('html[data-command="playVideo"]')
      .evaluate(() => parent.postMessage(JSON.stringify({ event: 'onStateChange', info: 0 }), '*'));
  }
}
