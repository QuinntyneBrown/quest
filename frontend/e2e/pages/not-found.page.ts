import { BasePage } from './base.page';
export class NotFoundPage extends BasePage {
  protected readonly path = '/nowhere';
  get heading() {
    return this.page.getByRole('heading', { level: 1, name: "That isn't on this device" });
  }
  get explanation() {
    return this.page.getByText("The route or ride you followed isn't here.");
  }
  get goToRoutes() {
    return this.page.getByRole('link', { name: 'Go to routes' });
  }
}
