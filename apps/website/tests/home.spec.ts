import { expect, type Page, test } from '@playwright/test';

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

/** The attributes of each element of the state demo, and the ones it shows. */
const readStateDemo = async (page: Page) => {
  const demo = page.locator('.state-demo');
  const real = await demo.locator('input, button').evaluateAll((elements) =>
    elements.map((element) =>
      [
        element.localName,
        ...[...element.attributes]
          .filter(({ name }) => /^(aria-(label|value|invalid)|data-|disabled)/.test(name))
          .map(({ name, value }) => (value ? `${name}="${value}"` : name))
          .sort(),
      ].join(' '),
    ),
  );
  const shown = (await demo.locator('code').allTextContents()).map((text) => {
    const [tag, ...attributes] = text.match(/[\w-]+(="[^"]*")?/g) ?? [];

    return [tag, ...attributes.sort()].join(' ');
  });

  return { real, shown };
};

const expectRealAttributes = (page: Page) =>
  expect(async () => {
    const { real, shown } = await readStateDemo(page);
    expect(real).toHaveLength(3);
    expect(shown).toEqual(real);
  }).toPass({ timeout: 5000 });

test('the attributes shown are the ones of the elements', async ({ page }) => {
  await openPage(page, '');
  const shown = page.locator('.state-demo code');

  await expect(shown.nth(2)).not.toContainText('disabled');
  await expect(shown.nth(1)).toContainText('data-disabled="true"');
  await expectRealAttributes(page);

  await page.locator('.state-demo').getByRole('button', { name: 'One seat more' }).click();
  await expect(shown.first()).toContainText('aria-valuenow="2"');
  await expect(shown.nth(1)).not.toContainText('disabled');
  await expectRealAttributes(page);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the attributes shown are the ones the server rendered', async ({ page }) => {
    await openPage(page, '');
    await expectRealAttributes(page);
  });
});

for (const width of [320, 1100, 1280]) {
  test(`an invalid value does not move the page at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ height: 800, width });
    await openPage(page, '');
    const demo = page.locator('.state-demo');
    const height = await demo.evaluate((element) => element.clientHeight);

    await demo.getByRole('spinbutton').fill('50');
    await expect(demo.locator('code').first()).toContainText('data-invalid="true"');
    await expectRealAttributes(page);
    expect(await demo.evaluate((element) => element.clientHeight)).toBe(height);
  });
}

test('the form with no CSS has the styles of the browser', async ({ page }) => {
  await openPage(page, '');
  const differences = await page.locator('[data-mode="none"]').evaluate((preview) => {
    const frame = document.createElement('iframe');
    document.body.append(frame);
    const plain = frame.contentDocument;

    if (!plain) {
      throw new Error('The frame has no document');
    }

    plain.documentElement.style.colorScheme = getComputedStyle(preview).colorScheme;

    return [...preview.querySelectorAll('input, button.jarl-button')].flatMap((element) => {
      const copy = plain.createElement(element.localName);
      copy.setAttribute('type', element.getAttribute('type') ?? '');
      plain.body.append(copy);
      const styles = getComputedStyle(element);
      const expected = getComputedStyle(copy);

      return [
        'font',
        'padding',
        'border',
        'border-radius',
        'color',
        'background-color',
        'appearance',
      ]
        .filter((name) => styles.getPropertyValue(name) !== expected.getPropertyValue(name))
        .map((name) => `${element.className} ${name}: ${styles.getPropertyValue(name)}`);
    });
  });

  expect(differences).toEqual([]);
});
