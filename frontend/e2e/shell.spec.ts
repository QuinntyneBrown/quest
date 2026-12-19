import { test, expect } from './fixtures/test';
import { AppHeader } from './pages/app-header';
import { HistoryPage } from './pages/history.page';
import { HomePage } from './pages/home.page';
import { NotFoundPage } from './pages/not-found.page';

test('@critical an unknown address says so and offers a way back to the routes', async ({
  page,
  baseURL,
  device,
}) => {
  await device.quinn();
  // Given an unknown address such as /nowhere
  const notFound = new NotFoundPage(page);
  // When the rider opens it
  await notFound.open();
  // Then the not-found page says so and offers a way back to the routes
  await expect(notFound.heading).toBeVisible();
  await expect(notFound.explanation).toBeVisible();
  await notFound.goToRoutes.click();
  await expect(new HomePage(page).heading).toContainText('What are we riding');
  expect(new HomePage(page).url).toBe(baseURL + '/');
});

test('moving between pages cross-fades', async ({ page, device }) => {
  await device.quinn();
  const header = new AppHeader(page);
  const home = new HomePage(page);
  await home.open();
  // The first page has settled, so only the move that follows is counted.
  await expect(home.heading).toBeVisible();
  await header.watchViewTransitions();
  await header.link('Ride history').click();
  await expect(new HistoryPage(page).heading).toBeVisible();
  const animations = await header.viewTransitionAnimations();
  expect(animations).toHaveLength(1);
  expect(animations[0]).toBeGreaterThan(0);
});

test('under reduced motion no view-transition animation runs', async ({ page, device }) => {
  await device.quinn();
  // Given prefers-reduced-motion: reduce
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const header = new AppHeader(page);
  const home = new HomePage(page);
  await home.open();
  // The first page has settled, so only the move that follows is counted.
  await expect(home.heading).toBeVisible();
  await header.watchViewTransitions();
  // When the rider moves from the home page to the history
  await header.link('Ride history').click();
  await expect(new HistoryPage(page).heading).toBeVisible();
  // Then no view-transition animation runs
  expect((await header.viewTransitionAnimations()).every((count) => count === 0)).toBe(true);
});

test('the header marks the current page and every page has one heading', async ({
  page,
  device,
}) => {
  await device.quinn();
  const header = new AppHeader(page);
  await new HomePage(page).open();
  await expect(header.link('Routes')).toHaveAttribute('aria-current', 'page');
  await header.link('Playlist').click();
  await expect(header.link('Playlist')).toHaveAttribute('aria-current', 'page');
  await expect(header.link('Routes')).not.toHaveAttribute('aria-current');
  await expect(new HomePage(page).heading).toHaveCount(1);
  await header.wordmark.click();
  await expect(header.link('Routes')).toHaveAttribute('aria-current', 'page');
});

test('the skip link moves focus to the content without leaving the page', async ({
  page,
  device,
}) => {
  await device.quinn();
  const header = new AppHeader(page);
  await new HistoryPage(page).open();
  await page.keyboard.press('Tab');
  await expect(header.skipLink).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(header.main).toBeFocused();
  await expect(new HistoryPage(page).heading).toBeVisible();
});
