import { expect, test } from '@playwright/test';

import { PAGES } from './pages';

test('no paragraph, list item or table cell is over 100 words', async ({ request }) => {
  const long: string[] = [];

  // Release notes are the changelogs of published versions.
  for (const path of PAGES.filter((each) => !each.includes('docs/releases/'))) {
    const html = (await (await request.get(path)).text())
      // The text of the API tables is the JSDoc of the packages.
      .replace(/<table class="api-table"[\s\S]*?<\/table>/g, '')
      // Inline code counts as one word, as a reader skims it.
      .replace(/<code\b[^>]*>[\s\S]*?<\/code>/g, 'code');

    for (const [, , inner = ''] of html.matchAll(/<(p|li|td)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
      const text = inner.replace(/<[^>]+>/g, ' ').trim();
      const words = text.split(/\s+/).length;

      if (words > 100) {
        long.push(`${path}: ${words}, ${text.slice(0, 60)}`);
      }
    }
  }

  expect(long).toEqual([]);
});
