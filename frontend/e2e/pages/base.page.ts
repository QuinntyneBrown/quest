import type { Page } from '@playwright/test';
export abstract class BasePage {
  constructor(protected readonly page: Page) {}
  protected abstract readonly path: string;
  open() {
    return this.page.goto(this.path);
  }
}
