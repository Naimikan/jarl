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

test('the three forms have the same HTML', async ({ page }) => {
  await openPage(page, '');
  const forms = await page.locator('.style-demo form').evaluateAll((elements) =>
    // Only the generated ids differ.
    elements.map((element) => element.outerHTML.replace(/ (aria-controls|for|id)="[^"]*"/g, '')),
  );

  expect(forms).toHaveLength(3);
  expect(new Set(forms).size).toBe(1);
});

test('narrow screens show one form at a time', async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 375 });
  await openPage(page, '');
  const captions = page.locator('.style-demo figcaption strong').filter({ visible: true });
  await expect(captions).toHaveText(['@jarl-ui/theme']);

  const heightOf = () => page.locator('.style-demo').evaluate((element) => element.clientHeight);
  const height = await heightOf();

  for (const [name, caption] of [
    ['No CSS', 'No CSS'],
    ['Your CSS', 'Your CSS'],
    ['Theme', '@jarl-ui/theme'],
  ] as const) {
    const button = page.getByRole('button', { exact: true, name });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(captions).toHaveText([caption]);
    // The page below stays where it is.
    expect(Math.abs((await heightOf()) - height)).toBeLessThanOrEqual(1);
  }
});

test('the attributes shown are the ones of the elements', async ({ page }) => {
  await openPage(page, '');
  const demo = page.locator('.state-demo');
  const field = demo.getByRole('spinbutton');

  const expectSameAttributes = async () => {
    const expected = await demo.locator('input, button').evaluateAll((elements) =>
      elements.map((element) => {
        const attributes = [...element.attributes]
          .filter(({ name }) => /^(aria-(label|value|invalid)|data-|disabled)/.test(name))
          .map(({ name, value }) => (value ? `${name}="${value}"` : name));

        return [element.localName, ...attributes.sort()].join(' ');
      }),
    );

    await expect
      .poll(async () =>
        (await demo.locator('code').allTextContents()).map((text) => {
          const [tag, ...attributes] = text.match(/[\w-]+(="[^"]*")?/g) ?? [];

          return [tag, ...attributes.sort()].join(' ');
        }),
      )
      .toEqual(expected);
  };

  // As the server rendered it.
  await expectSameAttributes();
  await expect(demo.locator('code').nth(1)).toContainText('data-disabled="true"');

  await demo.getByRole('button', { name: 'One seat more' }).click();
  await expect(demo.locator('code').first()).toContainText('aria-valuenow="2"');
  await expect(demo.locator('code').nth(1)).not.toContainText('disabled');
  await expectSameAttributes();

  await field.fill('50');
  await expect(demo.locator('code').first()).toContainText('data-invalid="true"');
  await expectSameAttributes();
});
