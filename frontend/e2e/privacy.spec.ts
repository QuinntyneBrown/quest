import { test, expect } from './fixtures/test';
test('@critical the app blocks connections outside localhost and YouTube', async ({ page }) => {
  await page.goto('/riders');
  const blocked = await page.evaluate(async () => {
    const violation = new Promise<boolean>((resolve) =>
      document.addEventListener(
        'securitypolicyviolation',
        (e) => resolve(e.effectiveDirective === 'connect-src'),
        { once: true },
      ),
    );
    try {
      await fetch('data:text/plain,blocked');
      return false;
    } catch {
      return violation;
    }
  });
  expect(blocked).toBe(true);
});
