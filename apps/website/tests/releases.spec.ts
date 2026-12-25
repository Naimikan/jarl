import { expect, test } from '@playwright/test';

import { openPage } from './pages';

test('the package of a change is a word of its own', async ({ page }) => {
  await openPage(page, 'docs/releases/v0-1-0/');
  const change = page.getByRole('listitem').filter({ hasText: 'design tokens and styles' });

  expect(await change.textContent()).toMatch(/^theme First release/);
});
