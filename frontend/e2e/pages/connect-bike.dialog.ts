import type { Page } from '@playwright/test';
export class ConnectBikeDialog {
  constructor(private readonly page: Page) {}
  get dialog() {
    return this.page.getByRole('dialog');
  }
  get heading() {
    return this.dialog.getByRole('heading', { level: 2 });
  }
  get connect() {
    return this.dialog.getByRole('button', { name: 'Connect', exact: true });
  }
  get tryAgain() {
    return this.dialog.getByRole('button', { name: 'Try again' });
  }
  get notNow() {
    return this.dialog.getByRole('button', { name: 'Not now' });
  }
  get done() {
    return this.dialog.getByRole('button', { name: 'Done' });
  }
  /** The notice that no bike was connected, or that connecting failed. */
  get notice() {
    return this.dialog.locator('.alert');
  }
  /** Elements made from the bike's name in the heading, which must never exist. */
  get markupInHeading() {
    return this.dialog.locator('.dialog__title *');
  }
}
