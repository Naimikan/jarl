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

  test('leave out the props that a part takes from Button', async ({ page }) => {
    await page.goto('docs/components/dialog/');

    for (const part of ['DialogTrigger', 'DialogClose']) {
      const table = page
        .getByRole('heading', { name: part, exact: true })
        .locator('xpath=following::table[1]');

      await expect(table.locator('tbody td:first-child')).toHaveText([
        'render',
        'nativeButton',
        'ref',
      ]);
    }
  });

  for (const component of ['dialog', 'input-number', 'tooltip']) {
    test(`do not repeat the props of the parts of ${component}`, async ({ request }) => {
      const response = await request.get(`docs/components/${component}.md`);
      const rows = (await response.text())
        .split('\n')
        .filter((line) => /^\| `\w+` \| `/.test(line));
      const isOwn = (row: string) => !/^\| `(render|ref|nativeButton)` /.test(row);
      const repeated = rows.filter((row, index) => isOwn(row) && rows.indexOf(row) !== index);

      expect(rows.length).toBeGreaterThan(5);
      expect(repeated).toEqual([]);
    });
  }
});
