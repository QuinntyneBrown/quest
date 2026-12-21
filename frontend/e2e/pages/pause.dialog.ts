import type { Page } from '@playwright/test';
/** The sheet over a paused ride. */
export class PauseDialog {
  constructor(private readonly page: Page) {}
  get dialog() {
    return this.page.getByRole('dialog', { name: 'Paused' });
  }
  /** A fact about the paused ride, by its label: "Segment", "Lap" or "Ride time". */
  fact(label: string) {
    return this.dialog.locator('.ride-sheet__facts div').filter({ hasText: label }).locator('dd');
  }
  get resume() {
    return this.dialog.getByRole('button', { name: 'Resume' });
  }
  get disconnect() {
    return this.dialog.getByRole('button', { name: 'Disconnect', exact: true });
  }
  get endRide() {
    return this.dialog.getByRole('button', { name: 'End ride' });
  }
}
