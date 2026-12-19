import type { Page } from '@playwright/test';
/** The question asked before a ride is ended early. */
export class EndRideDialog {
  constructor(private readonly page: Page) {}
  get dialog() {
    return this.page.getByRole('dialog', { name: 'End this ride?' });
  }
  get keepRiding() {
    return this.dialog.getByRole('button', { name: 'Keep riding' });
  }
  get endRide() {
    return this.dialog.getByRole('button', { name: 'End ride' });
  }
}
