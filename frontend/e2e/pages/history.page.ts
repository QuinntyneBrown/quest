import { BasePage } from './base.page';
export class HistoryPage extends BasePage {
  protected readonly path = '/history';
  get heading() {
    return this.page.getByRole('heading', { level: 1, name: 'Ride history' });
  }
  /** The line under the heading: whose rides these are, and how many. */
  get lede() {
    return this.page.locator('.page__lede');
  }
  /** The rides listed, in the order shown. */
  get rows() {
    return this.page.locator('a.history-row');
  }
  /** The text of every row, in the order shown. */
  rowTexts() {
    return this.rows.evaluateAll((rows) =>
      rows.map((row) => (row.textContent ?? '').replace(/\s+/g, ' ').trim()),
    );
  }
  row(index: number) {
    const row = this.rows.nth(index);
    return {
      link: row,
      route: row.locator('.history-row__name'),
      when: row.locator('.history-row__when'),
      endedEarly: row.locator('.tag').filter({ hasText: 'Ended early' }),
      pb: row.locator('.tag').filter({ hasText: 'PB' }),
      number: (label: 'Duration' | 'Output' | 'Work energy') =>
        row.locator('.history-row__numbers div').filter({ hasText: label }).locator('dd'),
    };
  }
  /** A chip of the route filter. */
  filter(name: string) {
    return this.page
      .getByRole('group', { name: 'Filter by route' })
      .getByRole('button', { name, exact: true });
  }
  get noRidesYet() {
    return this.page.getByText('No rides yet.');
  }
  get chooseRoute() {
    return this.page.getByRole('link', { name: 'Choose a route' });
  }
  noRidesOn(route: string) {
    return this.page.getByText(`No rides on ${route} yet.`);
  }
  get showAllRoutes() {
    return this.page.getByRole('button', { name: 'Show all routes' });
  }
  rideRoute(route: string) {
    return this.page.getByRole('link', { name: `Ride ${route}` });
  }
  get couldNotLoad() {
    return this.page.getByText('Your rides couldn’t be loaded');
  }
  get tryAgain() {
    return this.page.getByRole('button', { name: 'Try again' });
  }
}
