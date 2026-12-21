import type { Page } from '@playwright/test';
/** The question asked before a ride is ended early. */
export class EndRideDialog {
  constructor(private readonly page: Page) {}
  get dialog() {
    return this.page.getByRole('dialog', { name: 'End this ride?' });
  }
  get disconnectDialog() {
    return this.page.getByRole('dialog', { name: 'Disconnect from bike?' });
  }
  get keepRiding() {
    return this.dialog.or(this.disconnectDialog).getByRole('button', { name: 'Keep riding' });
  }
  get disconnect() {
    return this.disconnectDialog.getByRole('button', { name: 'End ride and disconnect' });
  }
  get endRide() {
    return this.dialog.getByRole('button', { name: 'End ride' });
  }
}
