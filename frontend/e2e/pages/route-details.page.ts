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
  get rideThisRoute() {
    return this.page.getByRole('link', { name: 'Ride this route' });
  }
  get backToRoutes() {
    return this.page.getByRole('main').getByRole('link', { name: 'Routes' });
  }
}
