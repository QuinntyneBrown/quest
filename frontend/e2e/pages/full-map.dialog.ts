import type { Page } from '@playwright/test';
/** The full map over the ride: the whole loop, where the rider is, the lap and the place. */
export class FullMapDialog {
  constructor(private readonly page: Page) {}
  /** The dialog, named for the place. */
  dialog(place: string) {
    return this.page.getByRole('dialog', { name: place });
  }
  private get panel() {
    return this.page.locator('.full-map');
  }
  /** The lap of the route being ridden. */
  get lap() {
    return this.panel.locator('.full-map__lap');
  }
  get fullscreen() {
    return this.panel.getByRole('button', { name: 'Fullscreen', exact: true });
  }
  get close() {
    return this.panel.getByRole('button', { name: 'Close the map' });
  }
  /** What the legend names, in order. */
  get legend() {
    return this.panel.locator('.full-map__legend li');
  }
  /** The map's drawing, once it has its scenery's loop. */
  get drawn() {
    return this.panel.locator('qs-full-map[data-ready="true"]');
  }
  /** How much of the loop has been ridden this lap, as a whole percentage. */
  async ridden() {
    return Number(await this.panel.locator('qs-full-map').getAttribute('data-ridden'));
  }
  /** Whether the drawing is hidden from assistive technology. */
  get drawing() {
    return this.panel.locator('canvas');
  }
  /** The size of the close button as a target, in CSS pixels. */
  async closeSize() {
    const box = await this.close.boundingBox();
    return { width: box?.width ?? 0, height: box?.height ?? 0 };
  }
  /** The name of the animation the panel opens with; `none` when it opens with none. */
  openingAnimation() {
    return this.panel.evaluate((panel) => getComputedStyle(panel).animationName);
  }
  /** Presses on the dimmed ride outside the map. */
  pressOutside() {
    return this.page.locator('qs-full-map-dialog').click({ position: { x: 8, y: 8 } });
  }
}
