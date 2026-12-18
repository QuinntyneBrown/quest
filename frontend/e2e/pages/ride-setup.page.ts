import { BasePage } from './base.page';
export class RideSetupPage extends BasePage {
  protected readonly path = '/routes/pyramid-30/ride';
  /** Opens ride setup against the simulated bike. */
  openSimulated() {
    return this.page.goto(this.path + '?simulate');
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
