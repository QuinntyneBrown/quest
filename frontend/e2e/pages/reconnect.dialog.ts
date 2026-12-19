import type { Page } from '@playwright/test';
/** The sheet over a ride whose bike has dropped. */
export class ReconnectDialog {
  constructor(private readonly page: Page) {}
  get dialog() {
    return this.page.getByRole('dialog');
  }
  get heading() {
    return this.dialog.getByRole('heading', { level: 2 });
  }
  /** The time left to reconnect, counted down. */
  get timeLeft() {
    return this.dialog.getByRole('timer');
  }
  /** The seconds until the ride resumes, once the bike is back. */
  get resumeIn() {
    return this.dialog.locator('.big-count');
  }
  get tryAgain() {
    return this.dialog.getByRole('button', { name: 'Try again' });
  }
  get endRide() {
    return this.dialog.getByRole('button', { name: 'End ride' });
  }
}
