import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

import { openPage } from './pages';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

// A screen reader may miss an element that appears with its text: `FieldError`, or an element with
// `role="alert"`, is in the page before the error.
test('no example adds an error to the page along with its element', () => {
  const files = execFileSync(
    'git',
    ['ls-files', 'apps/website/content/*.mdx', 'apps/website/content/*.tsx', 'skills/*.md'],
    { cwd: ROOT, encoding: 'utf8' },
  )
    .trim()
    .split('\n');

  const found = files.flatMap((file) => {
    const text = readFileSync(`${ROOT}${file}`, 'utf8');
    const errors = text.matchAll(/\{[^{}]*(?:&&|\?)\s*\(?\s*<\w+[^>]*\bid="[^"]*error/g);

    return [...errors]
      .filter(
        ({ index }) => !/(?:role="alert"|aria-live="\w+")[^<>]*>\s*$/.test(text.slice(0, index)),
      )
      .map(([match]) => `${file}: ${match}`);
  });

  expect(files.length).toBeGreaterThan(20);
  expect(found).toEqual([]);
});

test.describe('the examples of the Field page', () => {
  test.beforeEach(({ page }) => openPage(page, 'docs/components/field/'));

  test('an error can be sent twice, and is emptied in between', async ({ page }) => {
    const seats = page.getByLabel('Seats', { exact: true });
    const error = page.locator('.jarl-field', { has: seats }).locator('.jarl-field-error');
    const book = page.getByRole('button', { name: 'Book' });

    await book.click();
    await expect(error).toHaveText('Only 4 seats are left.');
    await expect(seats).toHaveValue('6');

    await book.click();
    await expect(error).toBeEmpty();
    await expect(error).toHaveText('Only 4 seats are left.');

    await seats.fill('3');
    await book.click();
    await expect(page.getByText('Seats booked: 3.')).toBeVisible();
    await expect(error).toBeEmpty();
  });

  test('a check says how it goes in a region that was there', async ({ page }) => {
    const username = page.getByLabel('Username');
    const field = page.locator('.jarl-field', { has: username });

    await username.fill('ada');
    await username.blur();
    await expect(field.getByRole('status')).toHaveText('Checking that it is free…');
    await expect(field.getByRole('status')).toHaveText('ada is free.');

    await username.fill('admin');
    await username.blur();
    await expect(field.locator('.jarl-field-error')).toHaveText('admin is taken. Try another one.');
  });
});
