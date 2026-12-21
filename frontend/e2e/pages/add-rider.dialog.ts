import type { Page } from '@playwright/test';
export class AddRiderDialog {
  constructor(private readonly page: Page) {}
  get dialog() {
    return this.page.getByRole('dialog', { name: 'Add a rider' });
  }
  get fullscreen() {
    return this.dialog.getByRole('button', { name: 'Fullscreen', exact: true });
  }
  get exitFullscreen() {
    return this.dialog.getByRole('button', { name: 'Exit fullscreen' });
  }
  get name() {
    return this.dialog.getByRole('textbox', { name: 'Your name' });
  }
  get error() {
    return this.dialog.locator('.field__error-text');
  }
  get addRider() {
    return this.dialog.getByRole('button', { name: 'Add rider' });
  }
  get cancel() {
    return this.dialog.getByRole('button', { name: 'Cancel' });
  }
  get close() {
    return this.dialog.getByRole('button', { name: 'Close' });
  }
  pickInstead(name: string) {
    return this.dialog.getByRole('button', { name: `Pick ${name} instead.` });
  }
  /** Whether the element with keyboard focus is inside the dialog. */
  holdsFocus() {
    return this.dialog.evaluate((dialog) => dialog.contains(document.activeElement));
  }
  async add(name: string) {
    await this.name.fill(name);
    await this.addRider.click();
  }
}
