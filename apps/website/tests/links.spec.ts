import { type APIRequestContext, expect, test } from '@playwright/test';

import { openPage, PAGES, pageName } from './pages';

// The HTML as it is served: a link has to work before the page hydrates.
const read = async (request: APIRequestContext, path: string) => (await request.get(path)).text();

const decode = (value: string) =>
  decodeURIComponent(
    value.replaceAll('&#x27;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&'),
  );

const findAll = (html: string, pattern: RegExp) =>
  [...html.matchAll(pattern)].map(([, value = '']) => decode(value));

for (const path of PAGES) {
  test(`the links of ${pageName(path)} go to a page and a section that exist`, async ({
    request,
  }) => {
    const html = await read(request, path);
    const links = findAll(html, /<a [^>]*?href="([^"]*)"/g).filter((href) => /^(#|\/)/.test(href));
    const broken: string[] = [];

    expect(links).not.toEqual([]);

    for (const href of new Set(links)) {
      const [target, id] = href.split('#');
      const response = target ? await request.get(target) : undefined;
      const targetHtml = response ? await response.text() : html;

      if (response?.ok() === false || (id && !findAll(targetHtml, / id="([^"]*)"/g).includes(id))) {
        broken.push(href);
      }
    }

    expect(broken).toEqual([]);
  });
}

test.describe('before the page hydrates', () => {
  test.use({ javaScriptEnabled: false });

  for (const path of PAGES.filter((page) => page.startsWith('docs/'))) {
    test(`${path} lists all its sections`, async ({ page }) => {
      await openPage(page, path);

      // Only the headings of the text: an example can have its own. A page of a version is not Markdown.
      const isVersion = /^docs\/releases\/./.test(path);
      const headings = page.locator(
        isVersion ? '.prose h2[id]' : '.prose :is(h2, h3):has(> .anchor)',
      );
      const ids = await headings.evaluateAll((elements) => elements.map(({ id }) => `#${id}`));
      const links = await page
        .locator('.toc .toc__link')
        .evaluateAll((elements) => elements.map((element) => element.getAttribute('href')));

      expect(links).toEqual(ids);
    });
  }
});
