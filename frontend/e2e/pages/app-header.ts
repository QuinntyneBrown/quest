import type { Page } from '@playwright/test';
/** The header every page shares, and the view transitions between pages. */
export class AppHeader {
  constructor(private readonly page: Page) {}
  get fullscreen() {
    return this.page.getByRole('banner').getByRole('button', { name: 'Fullscreen', exact: true });
  }
  get exitFullscreen() {
    return this.page.getByRole('banner').getByRole('button', { name: 'Exit fullscreen' });
  }
  private get nav() {
    return this.page.getByRole('navigation', { name: 'Primary' });
  }
  get wordmark() {
    return this.page.getByRole('link', { name: 'Quest, routes' });
  }
  get skipLink() {
    return this.page.getByRole('link', { name: 'Skip to content' });
  }
  get main() {
    return this.page.getByRole('main');
  }
  /** The notice under the header in a browser that cannot reach a bike. */
  get unsupportedBanner() {
    return this.page.getByRole('status').filter({ hasText: 'Quest needs Chrome or Edge' });
  }
  /** Anything that offers to connect a bike. */
  get connectControls() {
    return this.page
      .getByRole('button', { name: /connect/i })
      .or(this.page.getByRole('link', { name: /connect/i }));
  }

  /** The notice that a ride was cut short and has been kept. */
  get recoveredRideNotice() {
    return this.page.getByRole('status').filter({ hasText: 'cut short' });
  }
  get dismissNotice() {
    return this.recoveredRideNotice.getByRole('button', { name: 'Dismiss' });
  }

  riderSwitch(name: string) {
    return this.page.getByRole('link', { name: `Riding as ${name}. Switch rider` });
  }
  /** Elements made from the rider's name, which must never exist: a name is text. */
  get markupFromRiderName() {
    return this.page.locator('.rider-switch__name *');
  }
  get primaryNav() {
    return this.nav;
  }
  link(name: 'Routes' | 'Ride history' | 'Playlist') {
    return this.nav.getByRole('link', { name, exact: true });
  }
  /** Counts, from now on, the animations each view transition runs. */
  watchViewTransitions() {
    return this.page.evaluate(() => {
      const start = document.startViewTransition.bind(document);
      const seen: Promise<number>[] = [];
      (window as unknown as { viewTransitions: Promise<number>[] }).viewTransitions = seen;
      document.startViewTransition = ((update?: ViewTransitionUpdateCallback) => {
        const transition = start(update);
        seen.push(
          transition.ready.then(
            () =>
              document
                .getAnimations()
                .filter((animation) =>
                  (animation.effect as KeyframeEffect | null)?.pseudoElement?.startsWith(
                    '::view-transition',
                  ),
                ).length,
            () => 0,
          ),
        );
        return transition;
      }) as typeof document.startViewTransition;
    });
  }
  /** The number of animations of each view transition since `watchViewTransitions`. */
  viewTransitionAnimations() {
    return this.page.evaluate(() =>
      Promise.all((window as unknown as { viewTransitions: Promise<number>[] }).viewTransitions),
    );
  }
}
