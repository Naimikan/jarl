import { expect, test } from '@playwright/test';

import { openHomeMode, openPage } from './pages';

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
  test(`the title is two lines at ${width}px, and wraps when its text is spaced out`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openPage(page, '');
    const title = page.getByRole('heading', { level: 1 });
    const linesOf = () =>
      title.evaluate((element) =>
        Math.round(element.clientHeight / Number.parseFloat(getComputedStyle(element).lineHeight)),
      );

    expect(await linesOf()).toBe(2);

    // Playwright hides the scrollbar, which takes up to 17px from the title.
    await title.evaluate((element) => {
      element.style.marginInlineEnd = '17px';
    });
    expect(await linesOf()).toBe(2);

    // The spacing of WCAG 1.4.12.
    await title.evaluate((element) => {
      element.style.letterSpacing = '0.12em';
      element.style.wordSpacing = '0.16em';
    });
    expect(await linesOf()).toBeGreaterThan(2);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBe(0);
  });
}

test('the links of the texts are underlined', async ({ page }) => {
  await openPage(page, '');
  const links = page.locator('.home__fact a');

  await expect(links).toHaveCount(3);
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

for (const width of [375, 1280]) {
  test(`one form is shown at a time at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ height: 800, width });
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
}

test('the form has a heading that says what it is for', async ({ page }) => {
  await openPage(page, '');

  await expect(
    page.getByRole('heading', { level: 2, name: 'The same form with three stylesheets' }),
  ).toBeAttached();
});

test('the form fits in its panel at 320px', async ({ page }) => {
  await page.setViewportSize({ height: 800, width: 320 });
  await openPage(page, '');
  const cut = await page
    .locator('.style-demo__preview')
    .evaluateAll((previews) =>
      previews
        .filter(({ clientWidth, scrollWidth }) => scrollWidth > clientWidth)
        .map((preview) => preview.getAttribute('data-mode')),
    );

  expect(cut).toEqual([]);
});

for (const { hasTouch, width } of [
  { hasTouch: false, width: 1280 },
  { hasTouch: false, width: 320 },
  { hasTouch: true, width: 375 },
  { hasTouch: true, width: 320 },
]) {
  test.describe(`at ${width}px${hasTouch ? ' with touch' : ''}`, () => {
    test.use({ hasTouch, isMobile: hasTouch, viewport: { height: 800, width } });

    test('the form is in the middle of its space, clear of the styles', async ({ page }) => {
      await openPage(page, '');

      for (const mode of ['Theme', 'No CSS', 'Your CSS']) {
        const button = page.getByRole('button', { exact: true, name: mode });
        await button.click();
        const preview = page.locator('.style-demo__preview').filter({ visible: true });
        const [styles, outer, inner] = [
          await button.boundingBox(),
          await preview.boundingBox(),
          await preview.locator('form').boundingBox(),
        ];
        const above = (inner?.y ?? 0) - (outer?.y ?? 0);
        const below = (outer?.height ?? 0) - above - (inner?.height ?? 0);

        expect(Math.abs(above - below), mode).toBeLessThanOrEqual(1);
        // And of the focus ring around them.
        expect((styles?.y ?? 0) + (styles?.height ?? 0) + 4, mode).toBeLessThan(inner?.y ?? 0);
      }
    });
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
  await openHomeMode(page, 'Your CSS');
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
  await openHomeMode(page, 'Your CSS');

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

test('the size on the home is the one of the whole package', async ({ page }) => {
  await openPage(page, '');
  const text = await page.getByRole('main').getByText('All the components together').textContent();
  const size = text?.match(/[\d.]+ kB/)?.[0];
  expect(size).toBeDefined();

  await page.getByRole('link', { name: 'The size of each component' }).click();
  await expect(page.getByRole('cell', { exact: true, name: size })).toBeVisible();
});
