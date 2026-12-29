import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';

import { TEXT_SPACING } from './checks';
import { MANY_RELEASES_URL } from './many-releases';
import { openPage, PAGES, pageName } from './pages';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

const git = (...args: string[]) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });

const { exports, version } = JSON.parse(
  readFileSync(`${ROOT}packages/react/package.json`, 'utf8'),
) as { exports: object; version: string };
const TAG = `@jarl-ui/react@${version}`;
const TAGS = git('tag', '--list', '@jarl-ui/react@*').split('\n').filter(Boolean);
const LABEL = 'Not released yet:';
const MARKDOWN_LABEL = `Not released yet (${version} is the latest on npm):`;
const hasChangesets = readdirSync(`${ROOT}.changeset`)
  .filter((file) => file.endsWith('.md'))
  .some((file) =>
    /^['"]?@jarl-ui\/(react|theme)['"]?:/m.test(readFileSync(`${ROOT}.changeset/${file}`, 'utf8')),
  );

// The pull request of a release has the new version before its tag exists: then everything is in it.
const releasedEntries = TAGS.includes(TAG)
  ? Object.keys(JSON.parse(git('show', `${TAG}:packages/react/package.json`)).exports)
  : Object.keys(exports);

const readSource = (path: string) => {
  const file = `${ROOT}apps/website/content/${path}page.mdx`;

  return existsSync(file) ? readFileSync(file, 'utf8') : '';
};

test('the repository has the tags of the releases', () => {
  expect(
    TAGS,
    'Run `git fetch --tags` and `pnpm test:website --force`: without them nothing is marked.',
  ).not.toEqual([]);
});

for (const path of PAGES.filter((page) => /^docs\/(components|utilities)\/./.test(page))) {
  test(`${pageName(path)} says what is not released`, async ({ page, request }) => {
    const name = path.split('/').at(-2);
    const entry = `./${name}`;
    const isNew = entry in exports && !releasedEntries.includes(entry);
    const marks = [...readSource(path).matchAll(/<Unreleased after="([^"]+)"/g)];
    const count = marks.filter(([, after]) => after === version).length + (isNew ? 1 : 0);

    await openPage(page, path);
    await expect(page.getByRole('note').filter({ hasText: LABEL })).toHaveCount(count);

    if (count > 0) {
      expect(hasChangesets, 'The header says that everything is released').toBe(true);
    }

    const markdown = await (await request.get(path.replace(/\/$/, '.md'))).text();
    expect(markdown.split(`> **${MARKDOWN_LABEL}** `)).toHaveLength(count + 1);
    expect(markdown.includes(`${MARKDOWN_LABEL}** \`@jarl-ui/react/${name}\`.`)).toBe(isNew);
    expect(markdown).not.toContain('<Unreleased');

    const lists = path.startsWith('docs/components/')
      ? ['llms.txt', 'docs/components.md']
      : ['llms.txt'];

    for (const list of lists) {
      const lines = (await (await request.get(list)).text()).split('\n');
      const line = lines.find((text) => text.includes(`/${path.replace(/\/$/, '.md')}): `));
      expect(line?.endsWith(' Not released yet.'), list).toBe(isNew);
    }
  });
}

test('the cards say which components are not released', async ({ page }) => {
  await openPage(page, 'docs/components/');

  const marked = page.locator('.component-card').filter({ hasText: 'Not released yet.' });
  const hrefs = await marked
    .locator('.component-card__link')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  const expected = PAGES.filter((path) => {
    const name = /^docs\/components\/([\w-]+)\/$/.exec(path)?.[1];

    return name && `./${name}` in exports && !releasedEntries.includes(`./${name}`);
  });

  expect(hrefs.sort()).toEqual(expected.map((path) => `/jarl/${path}`).sort());
});

const findVersion = (page: Page) => page.getByRole('banner').getByText(/^Docs for \d/);

test('the header of the docs says their version', async ({ page }) => {
  await openPage(page, 'docs/components/tooltip/');
  const link = findVersion(page).and(page.getByRole('link'));

  await expect(link).toHaveText(`Docs for ${version}${hasChangesets ? ' + unreleased' : ''}`);
  await link.click();
  await expect(page).toHaveURL(/\/project-status\/#versions$/);
  await expect(page.getByRole('heading', { name: 'Versions' })).toBeInViewport();
});

for (const path of ['', 'not-a-page/', 'docs/not-a-page/']) {
  test(`${pageName(path)} has no version`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await openPage(page, path);
    // It opens once the page hydrates, which is when the version could show.
    await page.getByRole('banner').getByRole('button', { name: 'Search docs' }).click();
    await expect(page.getByRole('combobox', { name: 'Search docs' })).toBeVisible();

    await expect(page.locator('.docs-version, .docs-version-link')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

test('the version does not move the search', async ({ page }) => {
  const search = page.getByRole('banner').getByRole('button', { name: 'Search docs' });

  for (const width of [1088, 1280]) {
    await page.setViewportSize({ height: 600, width });
    await openPage(page, '');
    const { x } = (await search.boundingBox()) ?? {};
    await openPage(page, 'docs/components/tooltip/');

    expect((await search.boundingBox())?.x, `${width}px`).toBe(x);
  }
});

test.describe('with something that is not released', () => {
  // biome-ignore lint/style/useNamingConvention: the name of Playwright's option.
  test.use({ baseURL: MANY_RELEASES_URL });

  test('the page has a notice, with the version in the Markdown', async ({ page, request }) => {
    await openPage(page, 'docs/components/textarea/');
    await expect(page.getByRole('note').first()).toContainText(`${LABEL} @jarl-ui/react/textarea.`);

    const markdown = await (await request.get('markdown/docs/components/textarea.md')).text();
    expect(markdown).toContain(`> **${MARKDOWN_LABEL}** \`@jarl-ui/react/textarea\`.`);
  });

  for (const [spacing, css] of Object.entries({ usual: '* {}', wide: TEXT_SPACING })) {
    test(`the header says so on every width, with the ${spacing} text spacing`, async ({
      page,
    }) => {
      await openPage(page, 'docs/components/textarea/');
      await page.addStyleTag({ content: css });
      const banner = page.getByRole('banner');
      const search = banner.getByRole('button', { name: 'Search docs' });

      for (const width of [320, 360, 375, 576, 577, 768, 1024, 1025, 1087, 1088, 1280]) {
        await page.setViewportSize({ height: 600, width });
        const shown = banner.locator('.docs-version, .docs-version-link').filter({ visible: true });

        await expect(shown).toHaveText(`Docs for ${version} + unreleased`);

        const { height: headerHeight } = (await banner.boundingBox()) ?? { height: 0 };
        const box = (await shown.boundingBox()) ?? { height: 0, width: 0, x: 0, y: 0 };
        const other = (await search.boundingBox()) ?? { width: 0, x: 0 };
        const last = (await banner.getByRole('link').last().boundingBox()) ?? { width: 0, x: 0 };

        expect(
          box.x + box.width <= other.x || other.x + other.width <= box.x,
          `${width}px: apart from the search`,
        ).toBe(true);
        if (width <= 576) {
          const name = (await banner.getByText('Jarl', { exact: true }).boundingBox()) ?? {
            height: 0,
            y: 0,
          };
          expect(name.y + name.height, `${width}px: under the name`).toBeLessThanOrEqual(box.y);
        }

        // With wide spacing there are 3px over and under the letters.
        expect(box.y + box.height - 3, `${width}px: inside the header`).toBeLessThanOrEqual(
          headerHeight,
        );
        expect(last.x + last.width, `${width}px: the row fits`).toBeLessThanOrEqual(width - 15);
      }

      await page.setViewportSize({ height: 600, width: 320 });
      await expect(banner.getByRole('link', { exact: true, name: 'Jarl' })).toBeVisible();
    });
  }
});
