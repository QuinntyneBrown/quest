import type { Page } from '@playwright/test';
/** The ride itself: the clock and what is being ridden. */
export class RidePage {
  constructor(private readonly page: Page) {}
  get heading() {
    return this.page.getByRole('heading', { level: 1 });
  }
  /** The ride clock, such as "5:00". */
  get clock() {
    return this.page.locator('.ride-clock__elapsed');
  }
  /** The time left in the ride, such as "25:00 left". */
  get clockLeft() {
    return this.page.locator('.ride-clock__left');
  }
  /** Such as "Lap 2 of 3". */
  get lap() {
    return this.page.locator('.ride-lap strong');
  }
  private get segment() {
    return this.page.getByRole('region', { name: 'Current segment' });
  }
  /** The kind of the current segment, in words. */
  get kind() {
    return this.segment.locator('.segment-panel__name');
  }
  /** The kind's icon beside the word: a kind is never told by colour alone. */
  get kindIcon() {
    return this.segment.locator('.segment-panel__icon svg');
  }
  /** The time left in the current segment. */
  get segmentLeft() {
    return this.segment.locator('.segment-panel__left');
  }
  /** What comes next: its kind, its target resistance and its length. */
  get next() {
    return this.segment.locator('.segment-panel__next');
  }
  /** Whether the segment panel is counting down its last 3 seconds. */
  get countingDown() {
    return this.page.locator('.segment-panel[data-countdown]');
  }
  private get resistance() {
    return this.page.getByRole('region', { name: 'Resistance' });
  }
  get targetResistance() {
    return this.resistance.locator('.resistance__value');
  }
  /** The resistance the bike reports. */
  get bikeResistance() {
    return this.resistance.locator('.resistance__bike .num');
  }
  /** The link state, in words. */
  get ble() {
    return this.page.locator('.ble');
  }
  /** The strip across the top: the whole ride, with where the rider is. */
  get routeStrip() {
    return this.page.getByRole('img', { name: /^Ride progress/ });
  }
  /** The app's header, which the ride screen does not have. */
  get appHeader() {
    return this.page.getByRole('banner');
  }
  get rideComplete() {
    return this.page.getByRole('heading', { name: 'Ride complete' });
  }
  /** Whether the page is wider than the screen, so that it scrolls sideways. */
  scrollsSideways() {
    return this.page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
  }
  /** Stops the page's clock, so that time passes only when `pass` says so. */
  async holdTime() {
    await this.page.clock.pauseAt(await this.page.evaluate(() => Date.now() + 500));
  }
  /** Lets the screen redraw while time is held: a held clock holds the redraw too. */
  redraw() {
    return this.page.clock.runFor(20);
  }
  /** Lets exactly this many seconds of the ride pass. */
  pass(seconds: number) {
    return this.page.clock.runFor(seconds * 1000);
  }
}
