import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { type APIRequestContext, expect, type Page, test } from '@playwright/test';

const THEME = readFileSync(
  new URL('../../../packages/theme/dist/index.css', import.meta.url),
  'utf8',
);

/** The CSS samples between a heading of a page and the next one. */
const getCss = async (request: APIRequestContext, path: string, heading: string) => {
  const markdown = await (await request.get(path)).text();
  const section = markdown.split(`\n${heading}\n`)[1]?.split(/\n##+ /)[0] ?? '';

  return [...section.matchAll(/```css\n([\s\S]*?)```/g)].map(([, css = '']) => css);
};

/** The controls with the theme and the CSS of a sample, on the colors of the page. */
const render = (page: Page, css: string) =>
  page.setContent(`<!doctype html>
    <html lang="en">
      <title>Brand color</title>
      <style>${THEME}</style>
      <style>
        :root { color-scheme: light dark; }
        body { background: var(--jarl-color-surface); }
        *, *::before { transition: none !important; }
        ${css}
      </style>
      <main>
        <button class="jarl-button" data-variant="solid">Solid</button>
        <button class="jarl-button" data-variant="outline">Outline</button>
        <button class="jarl-button">Plain</button>
        <input aria-label="Checkbox" checked class="jarl-checkbox" type="checkbox" />
        <input aria-label="Radio" checked class="jarl-radio" type="radio" />
        <input aria-label="Switch" checked class="jarl-switch" role="switch" type="checkbox" />
        <span class="jarl-tooltip" data-side="top" data-state="open">Tooltip</span>
      </main>
    </html>`);

const expectContrast = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withRules('color-contrast').analyze();
  expect(violations.flatMap(({ nodes }) => nodes.map(({ target }) => target))).toEqual([]);
};

for (const { colorScheme, fills, tooltip } of [
  {
    colorScheme: 'light',
    fills: ['rgb(91, 33, 182)', 'rgb(76, 29, 149)', 'rgb(59, 7, 100)'],
    tooltip: 'rgb(30, 32, 39)',
  },
  {
    colorScheme: 'dark',
    fills: ['rgb(196, 181, 253)', 'rgb(221, 214, 254)', 'rgb(237, 233, 254)'],
    tooltip: 'rgb(232, 234, 240)',
  },
] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme });

    /** At rest, under the pointer and pressed. */
    const expectSolidButton = async (page: Page) => {
      const solid = page.getByRole('button', { name: 'Solid' });
      await expect(solid).toHaveCSS('background-color', fills[0]);
      await expectContrast(page);

      await solid.hover();
      await expect(solid).toHaveCSS('background-color', fills[1]);
      await expectContrast(page);

      await page.mouse.down();
      await expect(solid).toHaveCSS('background-color', fills[2]);
      await expectContrast(page);
      await page.mouse.up();
    };

    test('the brand color of Color tokens reaches what its text says', async ({
      page,
      request,
    }) => {
      const [brand = '', grayTooltip = ''] = await getCss(
        request,
        'docs/theme/tokens.md',
        '## Use your brand color',
      );
      await render(page, brand);

      for (const name of ['Checkbox', 'Radio', 'Switch']) {
        await expect(page.getByLabel(name)).toHaveCSS('background-color', fills[0]);
      }
      await expect(page.getByRole('button', { name: 'Outline' })).toHaveCSS('color', fills[0]);
      await expect(page.getByRole('button', { name: 'Plain' })).not.toHaveCSS('color', fills[0]);
      await expect(page.getByText('Tooltip')).toHaveCSS('background-color', fills[0]);
      await expectSolidButton(page);

      await render(page, brand + grayTooltip);
      await expect(page.getByText('Tooltip')).toHaveCSS('background-color', tooltip);
    });

    test('the brand color of Button can be read', async ({ page, request }) => {
      const [css = ''] = await getCss(
        request,
        'docs/components/button.md',
        '### Customizing the theme',
      );
      await render(page, css);
      await expectSolidButton(page);
    });
  });
}
