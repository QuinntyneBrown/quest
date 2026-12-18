import { BasePage } from './base.page';
export class HistoryPage extends BasePage {
  protected readonly path = '/history';
  get heading() {
    return this.page.getByRole('heading', { level: 1, name: 'Ride history' });
  }
}
