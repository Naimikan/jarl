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

for (const width of [1025, 1440, 1920]) {
  test(`the title is one line at ${width}px, and wraps when its text is spaced out`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, '');
    const title = page.getByRole('heading', { level: 1 });
    const linesOf = () =>
      title.evaluate((element) =>
        Math.round(element.clientHeight / Number.parseFloat(getComputedStyle(element).lineHeight)),
      );

    expect(await linesOf()).toBe(1);

    // Playwright hides the scrollbar, which takes up to 17px from the title.
    await title.evaluate((element) => {
      element.style.marginInlineEnd = '17px';
    });
    expect(await linesOf()).toBe(1);

    // The spacing of WCAG 1.4.12.
    await title.evaluate((element) => {
      element.style.letterSpacing = '0.12em';
      element.style.wordSpacing = '0.16em';
    });
    expect(await linesOf()).toBeGreaterThan(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBe(0);
  });
}

test('the three forms start at the same height, even when a caption wraps', async ({ page }) => {
  await page.setViewportSize({ width: 1040, height: 900 });
  await openPage(page, '');
  const tops = await page
    .locator('.style-demo form')
    .evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().top));

  expect(tops).toHaveLength(3);
  expect(new Set(tops).size).toBe(1);
});

test('the links of the texts are underlined', async ({ page }) => {
  await openPage(page, '');
  const links = page.locator('.home__text a');

  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
  }
});

test('the three forms have the same HTML', async ({ page }) => {
  await openPage(page, '');
  const forms = await page.locator('.style-demo form').evaluateAll((elements) =>
    // Only the generated ids differ.
    elements.map((element) => element.outerHTML.replace(/ (aria-controls|for|id)="[^"]*"/g, '')),
  );

  expect(forms).toHaveLength(3);
  expect(new Set(forms).size).toBe(1);
});

for (const width of [1025, 1920]) {
  test(`the code is the last row of the panel with the forms at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, '');
    const forms = await page.locator('.style-demo').boundingBox();
    const code = await page.locator('.home__jsx').boundingBox();

    expect(code?.x).toBe(forms?.x);
    expect(code?.width).toBe(forms?.width);
    expect(code?.y).toBeCloseTo((forms?.y ?? 0) + (forms?.height ?? 0), 0);
  });

  test(`the labels of the sizes do not touch at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, '');
    const labels = await page.locator('.home-sizes__row').evaluateAll((rows) =>
      rows.map((row) => {
        const boxes = [...row.children].map((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);

          return range.getBoundingClientRect();
        });

        return {
          left: Math.min(...boxes.map(({ left }) => left)),
          right: Math.max(...boxes.map(({ right }) => right)),
        };
      }),
    );

    expect(labels).toHaveLength(3);
    for (const [index, { left }] of labels.entries()) {
      expect(left).toBeGreaterThan(index === 0 ? 0 : (labels[index - 1]?.right ?? 0) + 16);
    }
  });
}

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

for (const width of [320, 1025, 1280]) {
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

test('a value over the limit changes the line of the field in "Your CSS"', async ({ page }) => {
  await openPage(page, '');
  const form = page.locator('[data-mode="own"]');
  const group = form.locator('.jarl-input-group');
  await expect(group).toHaveCSS('border-bottom-style', 'solid');

  await form.getByRole('spinbutton').fill('50');
  await expect(group).toHaveCSS('border-bottom-style', 'dashed');
});

test('each form is read after its caption', async ({ page }) => {
  await openPage(page, '');
  const first = await page
    .locator('.style-demo__item')
    .evaluateAll((elements) => elements.map((element) => element.firstElementChild?.localName));

  expect(first).toEqual(['figcaption', 'figcaption', 'figcaption']);
});

test('the buttons of "Your CSS" can be read in forced colors', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await openPage(page, '');

  for (const button of await page.locator('[data-mode="own"] .jarl-button').all()) {
    const readColors = () =>
      button.evaluate((element) => {
        const { backgroundColor, color } = getComputedStyle(element);

        return { backgroundColor, color };
      });
    const { backgroundColor, color } = await readColors();
    expect(color).not.toBe(backgroundColor);

    await button.hover();
    expect(await readColors()).toEqual({ backgroundColor, color });
  }

  const stepper = page.locator('[data-mode="own"]');
  await stepper.getByRole('spinbutton').fill('10');
  const colorOf = (name: string) =>
    stepper.getByRole('button', { name }).evaluate((element) => getComputedStyle(element).color);
  await expect(stepper.getByRole('button', { name: 'One seat more' })).toBeDisabled();
  expect(await colorOf('One seat more')).not.toBe(await colorOf('One seat less'));
});
