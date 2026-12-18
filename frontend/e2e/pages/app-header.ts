import type { Page } from '@playwright/test';
/** The header every page shares, and the view transitions between pages. */
export class AppHeader {
  constructor(private readonly page: Page) {}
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
  /** The rider switch, named for who is riding. */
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
