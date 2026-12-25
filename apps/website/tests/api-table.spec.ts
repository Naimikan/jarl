import { expect, test } from '@playwright/test';

test.describe('API tables', () => {
  test('list the values of a string type, in the order of its declaration', async ({ page }) => {
    await page.goto('docs/components/input/');

    const row = page
      .locator('.api-table')
      .first()
      .getByRole('row', { name: /^type / });

    await expect(row.getByRole('cell').nth(1)).toHaveText(
      "'email' | 'password' | 'search' | 'tel' | 'text' | 'url'",
    );
  });

  test('list the values of a type built from others', async ({ page }) => {
    await page.goto('docs/components/tooltip/');

    const row = page
      .locator('.api-table')
      .first()
      .getByRole('row', { name: /^placement / });

    for (const side of ['top', 'right', 'bottom', 'left']) {
      for (const value of [side, `${side}-start`, `${side}-end`]) {
        await expect(row.getByRole('cell').nth(1)).toContainText(`'${value}'`);
      }
    }
  });
});
