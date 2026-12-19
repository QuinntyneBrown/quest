import type { Page } from '@playwright/test';
/** The look page: how the rider looks on screen, one look chosen. */
export class LookPage {
  constructor(private readonly page: Page) {}
  open(routeId = 'pyramid-30') {
    return this.page.goto(`/routes/${routeId}/ride/look`);
  }
  get heading() {
    return this.page.getByRole('heading', { level: 1, name: 'Choose your look' });
  }
  get lede() {
    return this.page.locator('.page__lede');
  }
  private get group() {
    return this.page.getByRole('group', { name: 'Look' });
  }
  /** Every look's radio button; each is named in words for a screen reader. */
  get options() {
    return this.group.getByRole('radio');
  }
  /** The accessible name of every look, in order. */
  names() {
    return this.options.evaluateAll((inputs) =>
      inputs.map((input) => input.getAttribute('aria-label') ?? ''),
    );
  }
  /** The words under every figure, in order. */
  get texts() {
    return this.group.locator('.option__text');
  }
  /** The drawing of every look, as markup, to tell them apart. */
  figures() {
    return this.group
      .locator('svg.rider-figure')
      .evaluateAll((figures) => figures.map((figure) => figure.innerHTML));
  }
  /** Whether every figure is hidden from assistive technology: its name is in words. */
  figuresAreDecoration() {
    return this.group
      .locator('svg.rider-figure')
      .evaluateAll((figures) =>
        figures.every((figure) => figure.getAttribute('aria-hidden') === 'true'),
      );
  }
  option(name: string) {
    return this.group.getByRole('radio', { name, exact: true });
  }
  /** A look's card, to press as a rider would. */
  card(name: string) {
    return this.group.locator('.option').filter({ hasText: name });
  }
  /** What the page says of the look chosen. */
  get status() {
    return this.page.locator('.choice-bar__status');
  }
  get done() {
    return this.page.getByRole('link', { name: 'Done' });
  }
}
