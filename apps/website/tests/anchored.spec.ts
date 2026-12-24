import { expect, test } from '@playwright/test';

import { openPage } from './pages';

test('the trigger of the Placement example says whether its panel is open', async ({ page }) => {
  await openPage(page, 'docs/utilities/anchored/');
  const example = page.locator('h3:has-text("Placement") ~ .example').first();
  const trigger = example.getByRole('button', { name: 'Open' });
  const panel = example.locator('.anchored-panel');

  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect(panel).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(trigger).toHaveAttribute('aria-controls', (await panel.getAttribute('id')) ?? '');
});
