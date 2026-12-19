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
  /** Lets time run again at its own pace, as it does for a rider. */
  freeTime() {
    return this.page.clock.resume();
  }
  get pause() {
    return this.page.getByRole('button', { name: 'Pause ride' });
  }
  /** What the screen says once a ride has been ended before the route's end. */
  get rideEndedEarly() {
    return this.page.getByRole('heading', { name: 'Ride ended early' });
  }
  /** The large label shown over the scene when a segment starts. */
  get cue() {
    return this.page.locator('.cue__label');
  }
  get cueWord() {
    return this.page.locator('.cue__word');
  }
  get cueTarget() {
    return this.page.locator('.cue__target');
  }
  /** What a screen reader is told when a segment starts. */
  get cueAnnouncement() {
    return this.page.locator('.ride__announcer');
  }
  /** Whether the cue is hidden from assistive technology, which hears the announcement. */
  cueIsDecoration() {
    return this.page
      .locator('.cue')
      .evaluate((cue) => cue.closest('[aria-hidden="true"]') !== null);
  }
  /** The name of the animation that brings the cue in: a pulse, or a fade. */
  cueAnimation() {
    return this.cue.evaluate((label) => getComputedStyle(label).animationName);
  }
  /** Whether the cue lies over the target resistance, which it must never cover. */
  cueCoversResistance() {
    return this.page.evaluate(() => {
      const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const cue = box('.cue__label');
      const resistance = box('qs-resistance');
      return !(
        cue.right <= resistance.left ||
        cue.left >= resistance.right ||
        cue.bottom <= resistance.top ||
        cue.top >= resistance.bottom
      );
    });
  }
  /** A notice over the ride, such as that the bike is back. */
  get notice() {
    return this.page.locator('.ride-note');
  }
  /**
   * Lets the ride run, a second at a time, until the screen shows something, for what happens
   * at a time a spec need not know, such as the next attempt to reach the bike.
   */
  async passUntil(shown: () => Promise<boolean>, atMostSeconds = 20) {
    for (let second = 0; second < atMostSeconds; second++) {
      await this.redraw();
      if (await shown()) return;
      await this.pass(1);
    }
    await this.redraw();
  }
  /**
   * Lets the screen redraw, with time held, until it shows something that has to be loaded
   * first, such as a dialog. It takes well under a second of the ride's time.
   */
  async redrawUntil(shown: () => Promise<boolean>) {
    for (let nudge = 0; nudge < 25 && !(await shown()); nudge++) await this.redraw();
  }
  /** Lets the screen redraw while time is held: a held clock holds the redraw too. */
  redraw() {
    return this.page.clock.runFor(20);
  }
  /**
   * Lets the ride run on to this many seconds on its clock, with time held. A second of the
   * ride may already have gone by when time was held, so the first move of a spec is to a time
   * on the ride's own clock, not by a count of seconds.
   */
  async passTo(seconds: number) {
    await this.redraw();
    await this.redraw();
    const [minutes, rest] = (await this.clock.innerText()).split(':').map(Number);
    await this.pass(seconds - (minutes * 60 + rest));
    await this.redraw();
  }
  /** Lets exactly this many seconds of the ride pass. */
  pass(seconds: number) {
    return this.page.clock.runFor(seconds * 1000);
  }
}
