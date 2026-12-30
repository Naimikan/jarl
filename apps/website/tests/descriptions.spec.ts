import { expect, test } from '@playwright/test';

import { PAGES } from './pages';

test('the description of every page is whole sentences that fit in a search result', async ({
  request,
}) => {
  const wrong: string[] = [];

  for (const path of PAGES) {
    const html = await (await request.get(path)).text();
    const description = /<meta name="description" content="([^"]+)"/.exec(html)?.[1] ?? '';
    const { length } = description.replace(/&\w+;/g, '_');

    if (length > 160 || !/[.!?]$/.test(description)) {
      wrong.push(`${path}: ${length}, ${description}`);
    }
  }

  expect(wrong).toEqual([]);
});
