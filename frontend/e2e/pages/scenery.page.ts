import type { Page } from '@playwright/test';
/** The scenery page: the sceneries to ride through, one of them chosen. */
export class SceneryPage {
  constructor(private readonly page: Page) {}
  open(routeId = 'pyramid-30') {
    return this.page.goto(`/routes/${routeId}/ride/scenery`);
  }
  get heading() {
    return this.page.getByRole('heading', { level: 1, name: 'Choose a scenery' });
  }
  /** The line under the heading: scenery does not change the workout. */
  get lede() {
    return this.page.locator('.page__lede');
  }
  private get group() {
    return this.page.getByRole('group', { name: 'Scenery' });
  }
  /** The names of the sceneries offered, in order. */
  get names() {
    return this.group.locator('.option__title');
  }
  /** A scenery's radio button, named for the scenery. */
  option(name: string) {
    return this.group.getByRole('radio', { name });
  }
  /** A scenery's card, to press as a rider would. */
  card(name: string) {
    return this.group.locator('.option').filter({ hasText: name });
  }
  /** What the page says was chosen. */
  get status() {
    return this.page.getByRole('status').filter({ hasText: 'chosen' });
  }
  get done() {
    return this.page.getByRole('link', { name: 'Done' });
  }
  get backToSetup() {
    return this.page.getByRole('main').getByRole('link', { name: 'Ride setup', exact: true });
  }
  get couldNotLoad() {
    return this.page.getByText('The sceneries couldn’t be loaded');
  }
  get tryAgain() {
    return this.page.getByRole('button', { name: 'Try again' });
  }
  /** Makes the scenery list unreadable, as a broken install would. */
  failSceneries() {
    return this.page.route('**/scenery/index.json', (route) => route.fulfill({ json: {} }));
  }
  restoreSceneries() {
    return this.page.unroute('**/scenery/index.json');
  }
}
