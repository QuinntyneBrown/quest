import type { Page } from '@playwright/test';
/** The ride itself: the clock and what is being ridden. */
export class RidePage {
  constructor(private readonly page: Page) {}
  get heading() {
    return this.page.getByRole('heading', { level: 1 });
  }
  /** The ride clock, such as "5:00". */
  get clock() {
    return this.page.locator('.ride-clock');
  }
  /** Stops the page's clock, so that time passes only when `pass` says so. */
  async holdTime() {
    await this.page.clock.pauseAt(await this.page.evaluate(() => Date.now() + 500));
  }
  /** Lets exactly this many seconds of the ride pass. */
  pass(seconds: number) {
    return this.page.clock.runFor(seconds * 1000);
  }
}
