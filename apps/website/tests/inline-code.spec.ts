import { type APIRequestContext, expect, test } from '@playwright/test';

import { PAGES } from './pages';

// Release notes are the changelogs of published versions.
const DOC_PAGES = PAGES.filter(
  (path) => path.startsWith('docs/') && !path.startsWith('docs/releases/'),
);

const getHtml = async (request: APIRequestContext, path: string) =>
  (await (await request.get(path)).text())
    .replace(/<script\b[\s\S]*?<\/script>/g, '')
    .replace(/<pre\b[\s\S]*?<\/pre>/g, '');

/** The text of the elements with a tag, without the ones inside, by page. */
const findTexts = async (request: APIRequestContext, paths: string[], tag: 'code' | 'td') => {
  const texts: { path: string; text: string }[] = [];

  for (const path of paths) {
    const html = await getHtml(request, path);

    for (const [, inner = ''] of html.matchAll(
      new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g'),
    )) {
      texts.push({ path, text: inner.replace(/<[^>]+>/g, '') });
    }
  }

  expect(texts.length).toBeGreaterThan(0);

  return texts;
};

test('no table cell shows the backticks of its source', async ({ request }) => {
  const cells = await findTexts(request, DOC_PAGES, 'td');

  expect(cells.filter(({ text }) => text.includes('`'))).toEqual([]);
});

test('a default that is a sentence is not all code', async ({ request }) => {
  const codes = await findTexts(request, DOC_PAGES, 'code');

  expect(codes.filter(({ text }) => /^the |, false with /.test(text))).toEqual([]);

  const markdown = await (await request.get('docs/components/radio.md')).text();

  expect(markdown).toContain('| the one of the group, or `false` |');
  expect(markdown).toContain('| the one of the group |');
});

// Nobody finds `--jarl-radio-focus-outline-color` in the page when it says `-color`.
test('a CSS variable has its whole name in the tables', async ({ request }) => {
  const short: string[] = [];

  for (const path of DOC_PAGES) {
    const html = await getHtml(request, path);

    for (const [cell] of html.matchAll(/<td\b[\s\S]*?<\/td>/g)) {
      for (const [, name] of cell.matchAll(/<code\b[^>]*>(-[a-z][a-z-]*)<\/code>/g)) {
        short.push(`${path}: ${name}`);
      }
    }
  }

  expect(short).toEqual([]);
});

test('the options of a hook are not written as props', async ({ request }) => {
  const hooks = DOC_PAGES.filter((path) => path.startsWith('docs/utilities/'));
  const codes = await findTexts(request, hooks, 'code');

  expect(codes.filter(({ text }) => /^\w+=\{/.test(text))).toEqual([]);
});
