import { expect, test } from '@playwright/test';

import { openPage } from './pages';

test('the install command is copied in one line, and says so', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openPage(page, '');
  await page.getByRole('button', { name: 'Copy install command' }).click();

  await expect(page.getByText('Copied to clipboard')).toBeAttached();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'pnpm add @jarl-ui/react @jarl-ui/theme',
  );
});

for (const width of [375, 800, 1280, 1920]) {
  test(`the title lines up with the content of the header at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, '');

    const title = await page.getByRole('heading', { level: 1 }).boundingBox();
    const content = await page.locator('.header__inner').evaluate((element) => {
      const { paddingInlineStart } = getComputedStyle(element);

      return element.getBoundingClientRect().left + Number.parseFloat(paddingInlineStart);
    });

    expect(title?.x).toBeCloseTo(content, 0);
  });
}
