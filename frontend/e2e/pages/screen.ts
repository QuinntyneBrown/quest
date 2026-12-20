import type { Page } from '@playwright/test';
export class Screen {
  constructor(private page: Page) {}
  async open(path: string) {
    await this.page.goto(path);
    await this.page.getByRole('heading', { level: 1 }).first().waitFor();
    await this.page.evaluate(async () => {
      await document.fonts.ready;
    });
  }
  async layout() {
    return this.page.evaluate(async () => {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      );
      await Promise.allSettled(
        document
          .getAnimations()
          .filter((a) => a.effect?.getTiming().iterations !== Infinity)
          .map((a) => a.finished),
      );
      const errors: string[] = [];
      if (document.documentElement.scrollWidth > innerWidth) errors.push('sideways scroll');
      const scope = document.querySelector('[role=dialog]') ?? document;
      const controls = Array.from(
        scope.querySelectorAll<HTMLElement>(
          'a[href],button,input:not([type=hidden]),select,[role=button],[role=slider]',
        ),
      ).filter((el) => el.checkVisibility() && !el.closest('[inert],[aria-hidden=true]'));
      for (const control of controls) {
        const box = control.getBoundingClientRect();
        const name =
          control.getAttribute('aria-label') || control.innerText || control.outerHTML.slice(0, 80);
        if (box.width < 44 || box.height < 44) errors.push(name + ' below 44px');
        if (box.left < 0 || box.right > innerWidth) errors.push(name + ' clipped');
        const x = box.left + box.width / 2,
          y = box.top + box.height / 2;
        const hit = document.elementFromPoint(x, y);
        const label = hit?.closest('label');
        if (y >= 0 && y < innerHeight && !control.contains(hit) && label?.control !== control)
          errors.push(name + ' covered');
      }
      return errors;
    });
  }
}
