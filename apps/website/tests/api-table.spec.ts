import { expect, test } from '@playwright/test';

import { PAGES } from './pages';

// Their hooks work on any element, so the handlers have another type and the table is whole.
const WHOLE_TABLES = ['button', 'checkbox', 'switch'];
// The same props in every part that has them.
const PART_PROPS = /^\| `(nativeButton|ref|render)` /;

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

  test('leave out the props that a part or a hook takes from another one', async ({ page }) => {
    const tables = [
      ['dialog', 'DialogTrigger', ['render', 'nativeButton', 'ref']],
      ['dialog', 'DialogClose', ['render', 'nativeButton', 'ref']],
      [
        'input-number',
        'InputNumberIncrement and InputNumberDecrement',
        ['nativeButton', 'ref', 'render'],
      ],
      ['radio', 'useRadio', ['aria-describedby', 'ref', 'required']],
    ] as const;

    for (const [component, name, props] of tables) {
      await page.goto(`docs/components/${component}/`);

      const table = page
        .getByRole('heading', { name, exact: true })
        .locator('xpath=following::table[1]');
      const names = await table.locator('tbody td:first-child').allTextContents();

      expect(names.toSorted()).toEqual(props.toSorted());
    }
  });

  for (const path of PAGES) {
    const component = /^docs\/components\/([\w-]+)\/$/.exec(path)?.[1];

    if (!component || WHOLE_TABLES.includes(component)) {
      continue;
    }

    test(`list each prop of ${component} once`, async ({ request }) => {
      const response = await request.get(`docs/components/${component}.md`);
      const rows = (await response.text())
        .split('\n')
        .filter((line) => /^\| `\w+` \| `/.test(line) && !PART_PROPS.test(line));

      expect(rows.length).toBeGreaterThan(0);
      expect(rows.filter((row, index) => rows.indexOf(row) !== index)).toEqual([]);
    });
  }
});
