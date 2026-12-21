import { BasePage } from './base.page';
export class HomePage extends BasePage {
  protected readonly path = '/';
  get version() {
    return this.page.locator('.routes__version');
  }
  get heading() {
    return this.page.getByRole('heading', { level: 1 });
  }
  private get routes() {
    return this.page.getByRole('list', { name: 'All routes' });
  }
  /** The names of the routes offered, in order. */
  get routeNames() {
    return this.routes.locator('.route-card__name');
  }
  /** The card of one route: a link to its details. */
  route(name: string) {
    return this.routes
      .getByRole('link')
      .filter({ has: this.page.getByText(name, { exact: true }) });
  }
  /** The rider's best on a route, as its card shows it: "PB 182.0 kJ". */
  best(name: string) {
    return this.route(name).locator('.pb');
  }
  /** What a card says of a route the rider has no best on. */
  notRidden(name: string) {
    return this.route(name).getByText('Not ridden yet');
  }
  /** A route's length and laps, such as "30 min · 3 laps". */
  routeMeta(name: string) {
    return this.route(name).locator('.route-card__meta');
  }
  /** A route's profile: a picture with its segments said in words. */
  profile(name: string) {
    return this.route(name).getByRole('img');
  }
  /** The bars of one kind in a route's profile. */
  bars(name: string, kind: 'warm-up' | 'work' | 'recovery' | 'cool-down') {
    return this.profile(name).locator(`.profile__bar[data-kind="${kind}"]`);
  }
  /** The hatch drawn over a route's work bars, which tells them apart without colour. */
  hatches(name: string) {
    return this.profile(name).locator('.profile__hatch');
  }
  /** Whether every hatch over a route's work bars is painted with a pattern, not a flat colour. */
  hatchesArePatterns(name: string) {
    return this.hatches(name).evaluateAll((hatches) =>
      hatches.every((hatch) => getComputedStyle(hatch).fill.startsWith('url(')),
    );
  }
  /** The legend of segment kinds: each a word beside its icon. */
  get legend() {
    return this.page.getByRole('list', { name: 'Segment kinds' }).getByRole('listitem');
  }
  get legendIcons() {
    return this.page.getByRole('list', { name: 'Segment kinds' }).locator('.segment-tag__chip svg');
  }
  /** Makes the route files unreadable, as a broken install would. */
  failRoutes() {
    // An index that lists nothing readable: a failed request would be a console error, which
    // the guard fixture reports.
    return this.page.route('**/routes/index.json', (route) => route.fulfill({ json: {} }));
  }
  restoreRoutes() {
    return this.page.unroute('**/routes/index.json');
  }
  get routesError() {
    return this.page.locator('.empty--error');
  }
  get tryAgain() {
    return this.page.getByRole('button', { name: 'Try again' });
  }
  get url() {
    return this.page.url();
  }
  /** The first family of the heading's font, once every font the page asked for has settled. */
  headingFontFamily() {
    return this.heading.evaluate(async (element) => {
      await document.fonts.ready;
      return getComputedStyle(element).fontFamily.split(',')[0].replaceAll('"', '').trim();
    });
  }
  /** The origins of every font file the page has loaded. */
  loadedFontOrigins() {
    return this.page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .filter((entry) => new URL(entry.name).pathname.endsWith('.woff2'))
        .map((entry) => new URL(entry.name).origin),
    );
  }
  /** Whether the browser has the named family loaded, not a fallback. */
  hasLoadedFont(family: string) {
    return this.page.evaluate(
      (name) =>
        [...document.fonts].some(
          (face) => face.family.replaceAll('"', '') === name && face.status === 'loaded',
        ),
      family,
    );
  }
}
