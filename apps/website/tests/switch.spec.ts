import { expect, test } from '@playwright/test';

import { openPage } from './pages';

test('the example that saves each change goes back to the saved state when saving fails', async ({
  page,
}) => {
  await openPage(page, 'docs/components/switch/');
  const digest = page.getByRole('switch', { name: 'Weekly digest' });
  const error = page.getByText('Weekly digest is still on. The change was not saved.');

  // Quick changes: on, off (it fails) and on again.
  await digest.click();
  await digest.click();
  await digest.click();
  await expect(digest).toBeChecked();

  await digest.click();
  await expect(digest).not.toBeChecked();
  await expect(error).toBeVisible();
  await expect(digest).toBeChecked();
});

for (const [path, role, error] of [
  ['checkbox', 'checkbox', 'Accept the terms to continue.'],
  ['switch', 'switch', 'Turn it on to use the map.'],
] as const) {
  test(`the invalid example of ${path} announces its error, and only while there is one`, async ({
    page,
  }) => {
    await openPage(page, `docs/components/${path}/`);
    const message = page.locator('p').getByText(error, { exact: true });
    const control = page.getByRole(role, { description: error });

    await expect(control).toHaveAttribute('aria-invalid', 'true');
    await control.click();
    const region = page.locator('.example__preview [role="alert"]:empty').and(page.locator('div'));
    await expect(region).toHaveCount(1);
    await expect(message).toBeHidden();
    await expect(page.locator('.example__preview [aria-invalid]')).toHaveCount(0);

    // The region was in the page before the error, or a screen reader would not read it.
    await page.keyboard.press('Space');
    await expect(page.getByRole('alert').getByText(error, { exact: true })).toBeVisible();
  });
}
