import { expect } from '@playwright/test';
import { BasePage } from './base.page';
/** The current rider's playlist: add a video by its address, remove and reorder. */
export class PlaylistPage extends BasePage {
  protected readonly path = '/playlist';
  heading(rider: string) {
    return this.page.getByRole('heading', { level: 1, name: `${rider}’s playlist` });
  }
  /** The line under the heading: how many videos, and where they are kept. */
  get lede() {
    return this.page.locator('.page__lede');
  }
  get address() {
    return this.page.getByLabel('Paste a YouTube video link');
  }
  get add() {
    return this.page.getByRole('button', { name: 'Add', exact: true });
  }
  /** Why the address was refused. */
  get refusal() {
    return this.page.locator('.add-video .field__error-text');
  }
  /** Types an address and adds it. */
  async addAddress(address: string) {
    await this.address.fill(address);
    await this.add.click();
  }
  get emptyNote() {
    return this.page.getByText('Your playlist is empty.');
  }
  get rows() {
    return this.page.getByRole('list', { name: 'Videos in play order' }).locator('.video-row');
  }
  /** The titles of the videos, in play order. */
  get titles() {
    return this.rows.locator('.video-row__title');
  }
  /** The row of the video with this title. */
  row(title: string) {
    const row = this.rows.filter({
      has: this.page.locator('.video-row__title').getByText(title, { exact: true }),
    });
    return {
      row,
      title: row.locator('.video-row__title'),
      channel: row.locator('.video-row__meta'),
      up: row.getByRole('button', { name: `Move ${title} up` }),
      down: row.getByRole('button', { name: `Move ${title} down` }),
      remove: row.getByRole('button', { name: `Remove ${title}` }),
      handle: row.getByRole('button', { name: `Drag to reorder ${title}` }),
    };
  }
  /** Whether any element was made from a title's markup. */
  markupInTitles() {
    return this.rows.locator('.video-row__title *, .video-row__meta *').count();
  }
  /** Drags a video by its handle to where another one is. */
  async drag(title: string, onto: string) {
    const from = await this.row(title).handle.boundingBox();
    const to = await this.row(onto).row.boundingBox();
    if (!from || !to) throw new Error('A row to drag is not on the screen');
    // While the page is still arriving, a press lands on the transition and not on the handle.
    await this.page.waitForFunction(
      ([x, y]) => document.elementFromPoint(x, y)?.closest('.video-row__handle') != null,
      [from.x + from.width / 2, from.y + from.height / 2],
    );
    await this.page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await this.page.mouse.down();
    await this.page.mouse.move(from.x + from.width / 2, from.y + from.height / 2 + 12, {
      steps: 4,
    });
    await this.page.mouse.move(from.x + from.width / 2, to.y + to.height * 0.75, { steps: 12 });
    // The row is in the hand: lifted, with its place in the list held open.
    await expect(this.page.locator('.videos .cdk-drag-preview')).toBeVisible();
    await this.page.mouse.up();
  }
  /** The notice that titles need the internet. */
  get offlineNote() {
    return this.page.getByRole('status').filter({ hasText: 'Connect to the internet' });
  }
  /** The notice at the foot of the screen after a change. */
  get toast() {
    const toast = this.page.locator('.toast');
    return {
      toast,
      title: toast.locator('.toast__title'),
      text: toast.locator('.toast__text'),
      undo: toast.getByRole('button', { name: 'Undo' }),
      dismiss: toast.getByRole('button', { name: 'Dismiss' }),
    };
  }
  get couldNotLoad() {
    return this.page.getByText('Your playlist couldn’t be loaded');
  }
}
