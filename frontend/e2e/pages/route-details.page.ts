import type { Page } from '@playwright/test';
export class RouteDetailsPage {
  constructor(private readonly page: Page) {}
  open(id: string) {
    return this.page.goto('/routes/' + id);
  }
  get heading() {
    return this.page.getByRole('heading', { level: 1 });
  }
  /** Such as "30 min · 3 laps · 9 Work segments". */
  get meta() {
    return this.page.locator('.route-head__meta');
  }
  get description() {
    return this.page.locator('.route-head__description');
  }
  /** The large profile: a picture with its segments said in words. */
  get profile() {
    return this.page
      .getByRole('region', { name: 'Target resistance, segment by segment' })
      .getByRole('img');
  }
  /** The target resistance printed over each bar of the large profile. */
  get targets() {
    return this.page.locator('.profile__target');
  }
  /** The lap ruler under the profile: the warm-up, each lap and the cool-down, with its start. */
  get rulerParts() {
    return this.page.locator('.profile-axis__part');
  }
  private get yourBest() {
    return this.page.getByRole('region', { name: 'Your best' });
  }
  /** The rider's best work energy on the route, or a dash when there is none. */
  get bestValue() {
    return this.yourBest.locator('.best__value');
  }
  /** What the best is measured in. */
  get bestUnit() {
    return this.yourBest.locator('.best__unit');
  }
  /** The day the best was set. */
  get bestSet() {
    return this.yourBest.locator('.best__set');
  }
  get notRiddenYet() {
    return this.yourBest.getByText(
      'Not ridden yet. Finish this route once and it becomes your best.',
    );
  }
  /** "Your rides on this route": the heading over the trend and the list. */
  get yourRides() {
    return this.page.getByRole('heading', { name: 'Your rides on this route' });
  }
  /** The trend of work energy by ride: a picture with every ride said in words. */
  get trend() {
    return this.page.locator('svg.trend');
  }
  get trendDots() {
    return this.trend.locator('.trend__dot');
  }
  /** The dot of the best ride, which is larger and labelled PB. */
  get trendBest() {
    return this.trend.locator('.trend__dot--best');
  }
  /** The dots of rides that ended early, drawn hollow on the floor of the chart. */
  get trendEarly() {
    return this.trend.locator('.trend__dot--early');
  }
  get trendLabel() {
    return this.trend.locator('.trend__label');
  }
  /** The rider's rides on the route, oldest first: each "8 Apr 164.2 kJ" with any tag. */
  get rideRows() {
    return this.page.locator('.ride-list li');
  }
  /** How many of the rider's rides are shown, when there are more than fit. */
  get ridesShown() {
    return this.page.locator('.ride-list__more');
  }
  private get board() {
    return this.page.getByRole('region', { name: 'Leaderboard' });
  }
  get leaderboardHeading() {
    return this.page.getByRole('heading', { name: 'Leaderboard' });
  }
  /** The leaderboard's rows, first place first: "1st Maya 9 May 196.4 kJ". */
  get leaderboardRows() {
    return this.board.locator('.leaderboard__row');
  }
  /** The row of the rider who is looking, marked for assistive technology and with "You". */
  get leaderboardYou() {
    return this.board.locator('.leaderboard__row[aria-current="true"]');
  }
  /** The trophy beside first place. */
  get leaderboardTrophy() {
    return this.board.locator('.leaderboard__place svg');
  }
  get leaderboardEmpty() {
    return this.board.getByText('No one has finished this route yet.');
  }
  get rideThisRoute() {
    return this.page.getByRole('link', { name: 'Ride this route' });
  }
  get backToRoutes() {
    return this.page.getByRole('main').getByRole('link', { name: 'Routes' });
  }
}
