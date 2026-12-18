import { BasePage } from './base.page';
export class HomePage extends BasePage {
  protected readonly path = '/';
  get heading() {
    return this.page.getByRole('heading', { level: 1 });
  }
}
