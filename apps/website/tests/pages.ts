import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, type Page } from '@playwright/test';

const SITEMAP = fileURLToPath(new URL('../out/sitemap.xml', import.meta.url));

if (!existsSync(SITEMAP)) {
  throw new Error(
    'The website is not built. Run `pnpm test:website` from the root of the repository.',
  );
}

const sitemapPaths = [
  ...readFileSync(SITEMAP, 'utf8').matchAll(/<loc>[^<]*?\/jarl\/([^<]*)<\/loc>/g),
].map(([, path = '']) => path);

if (sitemapPaths.length === 0) {
  throw new Error('No page found in the sitemap.');
}

const UNKNOWN_PAGE = 'not-a-page/';

/** Every page of the export, relative to the base path, and the page for an unknown path. */
export const PAGES = [...sitemapPaths, UNKNOWN_PAGE];

/** Opens a page. Fails when the export does not have it: the server answers with the 404 page. */
export const openPage = async (page: Page, path: string) => {
  const response = await page.goto(path);

  expect(response?.status()).toBe(path.endsWith(UNKNOWN_PAGE) ? 404 : 200);
};

/** Opens the home with its form in a mode: "No CSS", "Theme" or "Your CSS". The other two are hidden. */
export const openHomeMode = async (page: Page, mode: string) => {
  await openPage(page, '');
  await page.getByRole('button', { exact: true, name: mode }).click();
};

/** The name of a page in the title of a test. */
export const pageName = (path: string) => path || 'home';

/** Opens the search from the header, looks for `query` and returns the results. */
export const searchFor = async (page: Page, query: string) => {
  await page.getByRole('banner').getByRole('button', { name: 'Search docs' }).click();
  await page.getByRole('combobox', { name: 'Search docs' }).fill(query);

  const options = page.getByRole('option');
  await expect(options.first()).toBeVisible();

  return options;
};
