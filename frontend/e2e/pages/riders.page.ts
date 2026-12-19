import { BasePage } from './base.page';
export class RidersPage extends BasePage {
  protected readonly path = '/riders';
  get heading() {
    return this.page.getByRole('heading', { level: 1, name: "Who's riding?" });
  }
  private get list() {
    return this.page.getByRole('list', { name: 'Riders' });
  }
  /** The names on the rider cards, in order. */
  get names() {
    return this.list.locator('.rider-card__name');
  }
  /** The colour of the helmet on a rider's portrait, as the browser paints it. */
  helmetColour(name: string) {
    return this.rider(name)
      .locator('.rider-avatar__helmet')
      .evaluate((helmet) => getComputedStyle(helmet).fill);
  }
  rider(name: string) {
    return this.list
      .getByRole('button')
      .filter({ has: this.page.getByText(name, { exact: true }) });
  }
  get addRider() {
    return this.list.getByRole('button', { name: /^Add a rider/ });
  }
  /** Elements made from a rider's name, which must never exist: a name is text. */
  get markupFromNames() {
    return this.list.locator('.rider-card__name *');
  }
  get url() {
    return this.page.url();
  }
}
