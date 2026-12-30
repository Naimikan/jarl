import { expect, test } from '@playwright/test';

import { openPage } from './pages';

const SITE = 'https://naimikan.github.io/jarl/';

// `pnpm test:examples` installs them. The links are to the published site, so `links.spec.ts` does not follow them.
test('the apps that Quick start offers are in the build', async ({ page, request }) => {
  await openPage(page, 'docs/get-started/quick-start/');
  const text = (await page.locator('main').textContent()) ?? '';
  const links = await page
    .locator(`main a[href^="${SITE}examples/"]`)
    .evaluateAll((elements) => elements.map((element) => element.getAttribute('href') ?? ''));
  const command = text.match(/https:\S+\.tgz/g) ?? [];

  expect(links).toHaveLength(2);
  await expect(page.getByRole('link', { exact: true, name: 'vite.tgz' })).not.toHaveAttribute(
    'target',
  );
  expect(command).not.toEqual([]);

  for (const url of [...links, ...command]) {
    const response = await request.get(url.replace(SITE, ''));

    expect(response.ok(), url).toBe(true);
    // The first two bytes of a gzip file.
    expect([...(await response.body()).subarray(0, 2)], url).toEqual([0x1f, 0x8b]);
  }
});
