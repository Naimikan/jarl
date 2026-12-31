import { expect, test } from '@playwright/test';

import { openPage, PAGES } from './pages';

const BUTTON = 'docs/components/button/';
const LABEL = 'Copy as Markdown';

// Each version has its own page, but only `docs/releases.md` in Markdown.
const DOC_PAGES = PAGES.filter(
  (path) => path.startsWith('docs/') && !/^docs\/releases\/./.test(path),
);

for (const path of DOC_PAGES) {
  test(`${path} copies its Markdown under the lead, and links it at the end`, async ({
    context,
    page,
  }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await openPage(page, path);
    const file = path.replace(/\/$/, '.md');
    const markdown = await (await page.request.get(file)).text();

    await expect(page.locator('h1 ~ p + .page-actions')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'View as Markdown' })).toHaveAttribute(
      'href',
      `/jarl/${file}`,
    );

    await page.getByRole('button', { name: LABEL }).click();
    await expect(
      page.getByRole('status').filter({ hasText: 'Copied to clipboard' }),
    ).toBeAttached();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(markdown.trimEnd());
  });
}

for (const path of ['docs/utilities/floating/', 'docs/utilities/anchored/']) {
  test(`${path} links its source and says its size`, async ({ page }) => {
    await openPage(page, path);
    const actions = page.locator('.page-actions');

    await expect(actions.getByRole('link', { name: 'Source' })).toHaveAttribute(
      'href',
      'https://github.com/Naimikan/jarl/tree/main/packages/react/src/utilities/floating',
    );
    await expect(actions.locator('.page-actions__size')).toHaveText(
      /^Size: [\d.]+ kB with brotli$/,
    );
  });
}

test('the size of useFloating is without useAnchored, which shares its entry point', async ({
  page,
}) => {
  const sizes: number[] = [];

  for (const path of ['docs/utilities/floating/', 'docs/utilities/anchored/']) {
    await openPage(page, path);
    const text = await page.locator('.page-actions__size').textContent();
    sizes.push(Number.parseFloat(text?.match(/[\d.]+/)?.[0] ?? ''));
  }

  expect(sizes[0]).toBeLessThan(sizes[1] ?? 0);
});

test('the button says it has copied without moving what is next to it', async ({
  context,
  page,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openPage(page, BUTTON);
  const button = page.getByRole('button', { name: LABEL });
  const size = page.locator('.page-actions__size');
  const before = await size.boundingBox();

  await button.click();

  await expect(button.getByText('Copied', { exact: true })).toBeVisible();
  // WCAG 2.5.3: the visible text is part of the name.
  await expect(button).toHaveAccessibleName(`Copied. ${LABEL}`);
  expect(before).not.toBeNull();
  expect(await size.boundingBox()).toEqual(before);
  await expect(button).toHaveAccessibleName(LABEL, { timeout: 10_000 });
});

test('a page whose Markdown does not load says it could not copy', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  await page.route('**/button.md', (route) => route.fulfill({ status: 500 }));
  await openPage(page, BUTTON);
  const button = page.getByRole('button', { name: LABEL });

  await button.click();

  await expect(button.getByText("Couldn't copy")).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: "Couldn't copy" })).toBeAttached();
  expect(errors).toEqual([]);
});

test('a page whose Markdown never arrives ends as a failed copy', async ({ context, page }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.route('**/button.md', () => {
    // No answer.
  });
  await openPage(page, BUTTON);
  const button = page.getByRole('button', { name: LABEL });

  await button.click();

  await expect(button.getByText("Couldn't copy")).toBeVisible({ timeout: 15_000 });
});

test('a second click during the download does not show the first as failed', async ({ page }) => {
  // Firefox and Safari reject a write when another one starts.
  await page.addInitScript(() => {
    let rejectPrevious: ((reason: Error) => void) | undefined;

    navigator.clipboard.write = ([item]) =>
      new Promise((resolve, reject) => {
        rejectPrevious?.(new DOMException('Replaced by another write.', 'NotAllowedError'));
        rejectPrevious = reject;
        item?.getType('text/plain').then(() => setTimeout(resolve, 300), reject);
      });
  });
  await openPage(page, BUTTON);
  const button = page.getByRole('button', { name: LABEL });
  const texts = await button.evaluateHandle((element) => {
    const seen: (string | null)[] = [];
    new MutationObserver(() => seen.push(element.textContent)).observe(element, {
      childList: true,
      subtree: true,
    });

    return seen;
  });

  await button.click();
  await button.click();

  await expect(button.getByText('Copied', { exact: true })).toBeVisible();
  expect((await texts.jsonValue()).join()).not.toContain("Couldn't copy");
});

for (const [reason, breakClipboard] of [
  [
    'the page has no clipboard',
    () => Object.defineProperty(navigator, 'clipboard', { value: undefined }),
  ],
  [
    'the browser rejects the copy',
    () => {
      navigator.clipboard.write = () => Promise.reject(new DOMException('No.', 'NotAllowedError'));
    },
  ],
] as const) {
  test(`nothing is left unhandled when the download fails and ${reason}`, async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.addInitScript(breakClipboard);
    await page.route('**/button.md', (route) => route.fulfill({ status: 500 }));
    await openPage(page, BUTTON);
    const button = page.getByRole('button', { name: LABEL });
    const answer = page.waitForResponse('**/button.md');

    await button.click();
    await answer;

    await expect(button.getByText("Couldn't copy")).toBeVisible();
    await expect(button).toHaveAccessibleName(LABEL, { timeout: 10_000 });
    expect(errors).toEqual([]);
  });
}
