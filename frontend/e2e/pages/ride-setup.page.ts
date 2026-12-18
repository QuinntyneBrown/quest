import { BasePage } from './base.page';
export class RideSetupPage extends BasePage {
  protected readonly path = '/routes/pyramid-30/ride';
  /** Opens ride setup against the simulated bike. */
  openSimulated() {
    return this.page.goto(this.path + '?simulate');
  }
  /** Connects the bike through the dialog and waits until the page shows it connected. */
  async connectBike() {
    await this.connect.click();
    await this.page
      .getByRole('dialog')
      .getByRole('button', { name: 'Connect', exact: true })
      .click();
    await this.linkState.filter({ hasText: 'Connected' }).waitFor();
    await this.page.getByRole('dialog').waitFor({ state: 'hidden' });
  }
  /**
   * Stops the page's clock, so that time passes only when `pass` says so. Hold time only to
   * count what a timer does: a page cannot navigate or render while its clock stands still.
   */
  async holdTime() {
    // Half a second ahead: the clock is still running, and a moment already past is refused.
    await this.page.clock.pauseAt(await this.page.evaluate(() => Date.now() + 500));
  }
  /** Lets exactly this much time pass on the page's clock. */
  pass(ms: number) {
    return this.page.clock.runFor(ms);
  }
  /** Closes Quest, as far as the page can tell: the browser says the page is being hidden. */
  closeQuest() {
    return this.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
  }
  get heading() {
    return this.page.getByRole('heading', { level: 1, name: 'Ready to ride' });
  }
  private get bike() {
    return this.page.getByRole('region', { name: 'Bike' });
  }
  get connect() {
    return this.bike.getByRole('button', { name: 'Connect your bike' });
  }
  /** What the bike card says while no bike is connected. */
  get notConnected() {
    return this.bike.getByText('Connect your bike to set the resistance as you ride.');
  }
  get bikeName() {
    return this.bike.locator('.bike-status__name');
  }
  /** Elements made from the bike's name, which must never exist: a name is text. */
  get markupFromBikeName() {
    return this.bike.locator('.bike-status__name *');
  }
  get linkState() {
    return this.bike.locator('.bike-status__meta').first();
  }
  get resistance() {
    return this.bike.locator('.bike-status__resistance .num');
  }
}
