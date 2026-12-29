import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

import { openPage, PAGES, pageName } from './pages';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

const git = (...args: string[]) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });

const { exports, version } = JSON.parse(
  readFileSync(`${ROOT}packages/react/package.json`, 'utf8'),
) as { exports: object; version: string };
const TAG = `@jarl-ui/react@${version}`;
const TAGS = git('tag', '--list', '@jarl-ui/react@*').split('\n').filter(Boolean);
const LABEL = `Not in version ${version}, the last one on npm:`;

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

    const markdown = await (await request.get(path.replace(/\/$/, '.md'))).text();
    expect(markdown.split(`> **${LABEL}** `)).toHaveLength(count + 1);
    expect(markdown.includes(`${LABEL}** \`@jarl-ui/react/${name}\`.`)).toBe(isNew);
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
