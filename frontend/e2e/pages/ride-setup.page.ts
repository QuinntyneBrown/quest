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
   * Connects the bike and starts the ride with time held, so the ride stands at exactly 0:00
   * and moves only when a spec says so. Time is held before Start ride is pressed: held after,
   * a second of the ride could already have gone by.
   */
  async startRideOnBike() {
    // A spec may have connected the bike already, to look at ride setup first.
    // Wait until the bike panel shows which it is, then connect only if it is not.
    const connected = this.linkState.filter({ hasText: 'Connected' });
    await this.connect.or(connected).first().waitFor();
    if (await this.connect.isVisible()) await this.connectBike();
    await this.holdTime();
    await this.startRide.click();
    // The ride screen is drawn on timers, which stand still with the clock: nudge them along.
    const clock = this.page.locator('.ride-clock__elapsed');
    // The screen's code is fetched in real time, however busy the machine, so the wait is in
    // real time too: up to 10 seconds, each nudge a millisecond of the ride's clock, which
    // keeps the ride well inside its first second.
    const deadline = Date.now() + 10_000;
    while (!(await clock.isVisible()) && Date.now() < deadline) {
      await this.page.clock.runFor(1);
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    await this.page.clock.runFor(20);
    await clock.waitFor();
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
  /**
   * Ships one more route with Quest for this spec: it is listed after the real ones and served
   * from the app's own origin, as a route file would be.
   */
  async shipRoute(route: { id: string; [field: string]: unknown }) {
    await this.page.route('**/routes/index.json', async (handler) => {
      const index = (await (await handler.fetch()).json()) as { routes: string[] };
      await handler.fulfill({ json: { routes: [...index.routes, route.id] } });
    });
    await this.page.route(`**/routes/${route.id}.json`, (handler) =>
      handler.fulfill({ json: route }),
    );
  }
  /** Opens ride setup for a route by its ID. */
  openFor(id: string, search = '') {
    return this.page.goto(`/routes/${id}/ride${search}`);
  }
  private get route() {
    return this.page.getByRole('region', { name: 'Route' });
  }
  /** The route of the next ride. */
  get routeName() {
    return this.route.locator('.route-card__name');
  }
  get routeMeta() {
    return this.route.locator('.route-card__meta');
  }
  get routeProfile() {
    return this.route.getByRole('img');
  }
  /** The scenery of the next ride, by name. */
  get sceneryName() {
    return this.page.locator('.scenery-hero__name');
  }
  /** The picture of the scenery, said in words. */
  get sceneryPicture() {
    return this.page.locator('.scenery-hero img');
  }
  get changeScenery() {
    return this.page.getByRole('link', { name: 'Change scenery' });
  }
  /** The look of the rider on screen, in words. */
  get lookName() {
    return this.page.getByRole('region', { name: 'Look' }).locator('.setup__look-name');
  }
  /** The figure drawn for the look. */
  get lookFigure() {
    return this.page.getByRole('region', { name: 'Look' }).locator('svg.rider-figure');
  }
  get changeLook() {
    return this.page.getByRole('link', { name: 'Change look' });
  }
  get changeRoute() {
    return this.route.getByRole('link', { name: 'Change route' });
  }
  get disconnect() {
    return this.page.getByRole('button', { name: 'Disconnect', exact: true });
  }
  get startRide() {
    return this.page.getByRole('button', { name: 'Start ride' });
  }
  /** Why the ride cannot start yet, or what it will be. */
  get startNote() {
    return this.page.locator('.start__why');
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
