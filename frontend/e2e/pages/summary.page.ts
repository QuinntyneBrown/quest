import type { Page } from '@playwright/test';
/** The ride summary: what a ride came to, straight after it or opened from the history. */
export class SummaryPage {
  constructor(private readonly page: Page) {}
  open(rideId: string) {
    return this.page.goto('/rides/' + rideId);
  }
  /** Waits until the app has gone to a ride's summary. */
  arrived() {
    return this.page.waitForURL(/\/rides\/[^/]+$/);
  }
  private get hero() {
    return this.page.locator('.summary-hero');
  }
  /** "New personal best!", "Ride complete", "Ride saved" or "Personal best". */
  get heading() {
    return this.page.getByRole('heading', { level: 1 });
  }
  /** The line over the heading: the route, and how the ride ended. */
  get kicker() {
    return this.hero.locator('.summary-hero__kicker');
  }
  /** The sentence under the heading: how the ride stands against the best. */
  get line() {
    return this.hero.locator('.summary-hero__line');
  }
  /** The ride's work energy, in kJ. */
  get workEnergy() {
    return this.hero.locator('.summary-hero__value');
  }
  /** The rider's new place on the leaderboard, when the ride moved them up. */
  get place() {
    return this.hero.locator('.summary-hero__place');
  }
  get seeLeaderboard() {
    return this.page.getByRole('link', { name: 'See leaderboard' });
  }
  get endedEarlyTag() {
    return this.hero.getByText('Ended early · not counted for your best');
  }
  /** Whether the hero is the lime one of a new best: `summary-hero--best`. */
  get heroIsBest() {
    return this.hero.evaluate((hero) => hero.classList.contains('summary-hero--best'));
  }
  /** The celebration of a new best. */
  get confetti() {
    return this.hero.locator('.confetti');
  }
  /** A stat by its name, as its number with its unit. */
  stat(name: string) {
    return this.page
      .locator('.stat-tile')
      .filter({ has: this.page.locator('dt', { hasText: new RegExp(`^${name}$`) }) })
      .locator('dd');
  }
  /** The power chart: a picture with its shape said in words. */
  get powerChart() {
    return this.page.getByRole('region', { name: 'Power across the ride' }).getByRole('img');
  }
  get powerBands() {
    return this.page.locator('.power-chart__band');
  }
  get powerAxis() {
    return this.page.locator('.power-chart__axis span');
  }
  /** The line under the chart: the route, the intensity and when it was ridden. */
  get meta() {
    return this.page.locator('.summary__meta');
  }
  get done() {
    return this.page.getByRole('link', { name: 'Done' });
  }
  get rideAgain() {
    return this.page.getByRole('link', { name: 'Ride again' });
  }
  get backToHistory() {
    return this.page.getByRole('link', { name: 'Back to ride history' });
  }
  /** The way back over the summary of a past ride. */
  get historyLink() {
    return this.page.getByRole('main').getByRole('link', { name: 'Ride history', exact: true });
  }
}
