import { expect, type Page, test } from '@playwright/test';

import { openPage } from './pages';

const TOKENS = 'docs/theme/tokens/';

/** The previews of a do and its don't, by the heading above them. */
const findPreviews = (page: Page, heading: string) => {
  const pair = page.locator(`h3:has-text("${heading}") ~ .guidelines`).first();
  const find = (kind: string) => pair.locator(`[data-kind="${kind}"] .guideline__preview`);

  return { dont: find('dont'), do: find('do') };
};

for (const { colorScheme, forcedColors } of [
  { colorScheme: 'light', forcedColors: 'none' },
  { colorScheme: 'dark', forcedColors: 'none' },
  { colorScheme: 'light', forcedColors: 'active' },
  { colorScheme: 'dark', forcedColors: 'active' },
] as const) {
  test.describe(`${colorScheme}, forced colors: ${forcedColors}`, () => {
    test.use({ colorScheme, contextOptions: { forcedColors } });

    test('each preview shows what its text says', async ({ page }) => {
      await openPage(page, TOKENS);

      const role = findPreviews(page, 'Restyle a role');
      const surface = role.do.locator('.token-preview');
      const checkbox = role.do.locator('.jarl-checkbox');
      for (const element of [surface, role.do.getByText('Cancel'), checkbox]) {
        await expect(element).toHaveCSS('background-color', 'rgb(255, 243, 214)');
      }
      await expect(role.do.getByText('Save')).toHaveCSS('outline-color', 'rgb(23, 25, 28)');
      await expect(role.dont.getByText('Save')).toHaveCSS('outline-color', 'rgb(163, 72, 15)');
      await expect(role.dont.getByText('Cancel')).toHaveCSS('color', 'rgb(163, 72, 15)');

      const modes = findPreviews(page, 'Cover both color modes');
      const colors = (preview: typeof modes.do) =>
        preview
          .locator('.token-preview__card')
          .evaluateAll((cards) => cards.map((card) => getComputedStyle(card).color));
      expect(await colors(modes.do)).toEqual(['rgb(31, 41, 55)', 'rgb(229, 231, 235)']);
      expect(await colors(modes.dont)).toEqual(['rgb(31, 41, 55)', 'rgb(31, 41, 55)']);

      const region = findPreviews(page, 'Restyle one region');
      const firstCheckbox = (preview: typeof region.do) =>
        preview.locator('.jarl-checkbox').first();
      const themeColor = colorScheme === 'light' ? 'rgb(30, 32, 39)' : 'rgb(232, 234, 240)';
      await expect(firstCheckbox(region.do)).toHaveCSS('background-color', 'rgb(50, 96, 255)');
      await expect(firstCheckbox(region.dont)).toHaveCSS('background-color', themeColor);

      const own = findPreviews(page, 'Style your own components');
      const focus = colorScheme === 'light' ? 'rgb(185, 81, 0)' : 'rgb(255, 153, 99)';
      await expect(own.do.getByText('Pay')).toHaveCSS('outline-color', focus);
      const text = colorScheme === 'light' ? 'rgb(23, 25, 28)' : 'rgb(232, 234, 240)';
      await expect(own.do.getByText('Invoices')).toHaveCSS('color', text);
      await expect(own.dont.getByText('Invoices')).toHaveCSS('color', focus);
    });
  });
}

test('the previews are not cut at 320px with text at 200%', async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 320 });
  await openPage(page, TOKENS);
  await page.addStyleTag({ content: 'html { font-size: 200% }' });

  const cut = await page
    .locator('.token-preview, .guideline__preview')
    .evaluateAll((boxes) =>
      boxes
        .filter((box) => box.scrollWidth > box.clientWidth || box.scrollHeight > box.clientHeight)
        .map((box) => box.textContent),
    );
  expect(cut).toEqual([]);
});

test('a preview is a picture with a text, out of the Tab order', async ({ page }) => {
  await openPage(page, TOKENS);
  const previews = page.locator('.guideline__preview');

  expect(await previews.count()).toBeGreaterThan(0);
  for (const preview of await previews.all()) {
    await expect(preview).toHaveRole('img');
    await expect(preview).toHaveAccessibleName(/\w/);
  }

  const focusable = await previews.locator('button, input').evaluateAll((controls) =>
    controls.filter((control) => {
      (control as HTMLElement).focus();
      return document.activeElement === control;
    }),
  );
  expect(focusable).toEqual([]);
});

test('the groups, the copy buttons and the Markdown say which one is the do', async ({
  page,
  request,
}) => {
  await openPage(page, TOKENS);
  for (const name of ['Do', "Don't"]) {
    await expect(page.getByRole('group', { exact: true, name }).first()).toBeVisible();
  }
  for (const kind of ['do', "don't"]) {
    const name = `Copy code: Restyle a role, ${kind}`;
    await expect(page.getByRole('button', { exact: true, name })).toBeVisible();
  }

  const markdown = await (await request.get('docs/theme/tokens.md')).text();
  expect(markdown).toContain('\n**Do:** Change a semantic color');
  expect(markdown).toContain("\n**Don't:** Change a palette shade");
  expect(markdown).not.toContain('previewLabel');
});
