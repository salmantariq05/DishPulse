import { expect, test } from '@playwright/test';

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

// Outside services are replaced, so the tests check our code and not someone else's uptime.
test.beforeEach(async ({ page }) => {
  await page.route(/images\.unsplash\.com/, (r) => r.fulfill({ contentType: 'image/png', body: PIXEL }));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
});

test('explorer shows nine dishes, then the rest', async ({ page }) => {
  await page.goto('/#explorer');
  await expect(page.locator('article')).toHaveCount(9);
  await page.getByRole('button', { name: /Show \d+ more dishes/ }).click();
  await expect(page.locator('article')).toHaveCount(14);
  await expect(page.getByRole('button', { name: /more dishes/ })).toHaveCount(0);
});

test('search waits for typing to stop, then filters, and can be reset', async ({ page }) => {
  // The fake clock must be in place before the app starts any timers
  await page.clock.install({ time: 0 });
  await page.goto('/#explorer');
  await page.clock.pauseAt(60_000);
  const search = page.getByRole('searchbox');
  await expect(page.locator('article')).toHaveCount(9);

  await search.fill('karahi');
  await page.clock.runFor(100);
  await expect(page.locator('article')).toHaveCount(9);
  await page.clock.runFor(300);
  await expect(page.locator('article')).toHaveCount(1);

  await search.fill('sushi');
  await page.clock.runFor(300);
  await expect(page.getByText('No dishes match those filters')).toBeVisible();
  await page.clock.resume();
  await page.getByRole('button', { name: 'Reset All Filters' }).click();
  await expect(page.locator('article')).toHaveCount(9);
});

test('a check-in is saved and survives a reload', async ({ page }) => {
  await page.goto('/#detail/chicken-karahi');
  await page.getByLabel('Structured Tasting Note').fill('Fresh ginger and a rich tomato masala.');
  await page.getByRole('button', { name: 'Submit Food Experience' }).click();
  await expect(page.getByRole('status')).toContainText('Experience logged');
  await expect(page.getByText('LOCAL SESSION (1)')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Fresh ginger and a rich tomato masala.')).toBeVisible();
});

test('a check-in that cannot be saved is removed and the text is kept', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await page.goto('/#detail/chicken-karahi');
  const note = page.getByLabel('Structured Tasting Note');
  await note.fill('Fresh ginger and a rich tomato masala.');
  await page.getByRole('button', { name: 'Submit Food Experience' }).click();
  await expect(page.getByRole('alert')).toContainText('could not save');
  await expect(page.getByText('LOCAL SESSION (0)')).toBeVisible();
  await expect(note).toHaveValue('Fresh ginger and a rich tomato masala.');
});

test('the page still works when the 3D code fails to load', async ({ page }) => {
  await page.route(/Dish3DViewport-.*\.js/, (r) => r.abort());
  await page.goto('/#overview');
  await expect(page.getByText('3D preview could not load')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

for (const width of [320, 375, 768, 1024, 1440]) {
  test(`no sideways scrolling at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const route of ['overview', 'explorer', 'pulse', 'detail/chicken-tikka-pizza', 'compare']) {
      await page.goto(`/#${route}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(0);
    }
  });
}
