import { type APIRequestContext, expect, test } from '@playwright/test';

import { PAGES } from './pages';

const SITE_URL = 'https://naimikan.github.io/jarl/';

// Each version has its own page, but only `docs/releases.md` in Markdown.
const DOC_PAGES = PAGES.filter(
  (path) => path.startsWith('docs/') && !/^docs\/releases\/./.test(path),
);

const toMarkdownPath = (path: string) => path.replace(/\/$/, '.md');

const read = async (request: APIRequestContext, path: string) => {
  const response = await request.get(path);
  expect(response.status(), path).toBe(200);

  return response.text();
};

const withoutCode = (markdown: string) =>
  markdown.replace(/^ *```[\s\S]*?^ *```/gm, '').replace(/`[^`\n]+`/g, '');

test.describe('docs in Markdown', () => {
  test('llms.txt links every page of the docs', async ({ request }) => {
    const index = await read(request, 'llms.txt');
    const links = [...index.matchAll(/\]\(([^)]+)\.md\)/g)].map(([, url]) => `${url}/`);

    expect(links.sort()).toEqual(DOC_PAGES.map((path) => `${SITE_URL}${path}`).sort());
    expect(index).not.toContain('](#');
    expect(index).toContain('not released yet');
  });

  test('llms-full.txt has every page', async ({ request }) => {
    const full = await read(request, 'llms-full.txt');

    for (const path of DOC_PAGES) {
      const page = await read(request, toMarkdownPath(path));
      expect(full).toContain(`Source: ${SITE_URL}${toMarkdownPath(path)}\n\n${page}`);
    }
  });

  for (const path of DOC_PAGES) {
    test(`${path} has a Markdown version`, async ({ page, request }) => {
      const markdown = await read(request, toMarkdownPath(path));
      const prose = withoutCode(markdown);

      expect(markdown).toMatch(/^# \S/);
      expect(prose, 'JSX left in the text').not.toMatch(/<\/?[A-Z]|^import |^export /m);

      await page.goto(path);
      await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute(
        'href',
        `${SITE_URL}${toMarkdownPath(path)}`,
      );

      const targets = [...prose.matchAll(/\]\(([^)\s]+)\)/g)].map(([, url = '']) => url);
      expect(targets.filter((url) => url.startsWith('/'))).toEqual([]);

      for (const url of targets) {
        const [file = '', id] = url.replace(SITE_URL, '').split('#');

        if (url.startsWith(SITE_URL)) {
          await read(request, file);
        }

        // The heading ids come from the HTML version of the page.
        if (id && (url.startsWith(SITE_URL) || url.startsWith('#'))) {
          const html = await read(request, file ? file.replace(/\.md$/, '/') : path);
          expect(html, url).toContain(`id="${id}"`);
        }
      }
    });
  }

  test('Work with AI says how big llms-full.txt is', async ({ page, request }) => {
    const size = Buffer.byteLength(await read(request, 'llms-full.txt'));
    const path = 'docs/get-started/work-with-ai/';
    const text = `about ${Math.round(size / 10_000) * 10} kB`;

    expect(await read(request, toMarkdownPath(path))).toContain(text);
    await page.goto(path);
    await expect(page.getByRole('main')).toContainText(text);
  });

  test('links to the files of this site open in a new tab, with an arrow', async ({ page }) => {
    await page.goto('docs/get-started/work-with-ai/');

    for (const file of ['llms.txt', 'llms-full.txt', 'docs/components/button.md']) {
      const link = page.locator(`main a[href="${SITE_URL}${file}"]`);
      await expect(link).toHaveAccessibleName(`${file} (opens in a new tab)`);
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(link.locator('.external-link__icon')).toBeVisible();
    }
  });

  test('keeps the code of the examples and resolves the generated tables', async ({ request }) => {
    const tooltip = await read(request, 'docs/components/tooltip.md');
    const status = await read(request, 'docs/get-started/project-status.md');
    const theme = await read(request, 'docs/theme.md');

    expect(tooltip).toContain('<TooltipContent>');
    expect(tooltip).toMatch(/^\| `placement` \| `'top' \\\| 'right'/m);
    expect(status).toMatch(/^\| `@jarl-ui\/react\/button` \| \d/m);
    expect(theme).toMatch(/^\| blue \|.*`#3260ff`/m);
  });
});
