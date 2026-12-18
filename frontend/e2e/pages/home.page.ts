import { BasePage } from './base.page';
export class HomePage extends BasePage {
  protected readonly path = '/';
  get heading() {
    return this.page.getByRole('heading', { level: 1 });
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
