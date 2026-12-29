import { expect, test } from '@playwright/test';

import { openPage, PAGES, pageName } from './pages';

// axe checks the value of `autocomplete`, and not that a field about the user has one (WCAG 1.3.5).
// The cards of the Components page are pictures, in an `inert` element.
for (const path of PAGES) {
  test(`${pageName(path)}: every email field has autocomplete`, async ({ page }) => {
    await openPage(page, path);

    await expect(
      page.locator('input[type="email"]:not([autocomplete="email"], [inert] *)'),
    ).toHaveCount(0);
  });
}
