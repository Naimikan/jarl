import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';

import { openPage } from './pages';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

/**
 * The errors that a condition adds to the page along with their element, which a screen reader may miss: `FieldError`,
 * or an element with `role="alert"`, has to be there before the error.
 */
const findLateErrors = (text: string) =>
  [...text.matchAll(/(?:&&|\?|:)\s*\(?\s*<(\w+)([^>]*)>/g)]
    .filter(({ 1: tag, 2: attributes, index }) => {
      const isInLiveRegion = /(?:role="alert"|aria-live="\w+")[^<>]*>\s*\{[^{}]*$/.test(
        text.slice(0, index),
      );
      const isError = /\bid=["{][^"}]*error|\brole="alert"/i.test(attributes);

      return tag === 'FieldError' || (isError && !isInLiveRegion);
    })
    .map(([match]) => match);

test('an error added along with its element is found', () => {
  for (const late of [
    '{error && <p id="age-error">{error}</p>}',
    '{error && (\n  <p className="error" id="age-error">',
    '{error ? <p id={errorId}>{error}</p> : null}',
    '{!error ? null : <p id="age-error">',
    '{error && <FieldError>{error}</FieldError>}',
    '{error && <p role="alert">{error}</p>}',
  ]) {
    expect(findLateErrors(late), late).toHaveLength(1);
  }

  for (const fine of [
    '<FieldError>{error}</FieldError>',
    '<FieldError>{errors.length > 0 && <ul>',
    '<div role="alert">{error && <p id="age-error">{error}</p>}</div>',
    '<p id="age-error">{error}</p>',
    '{saved && <p id="age-help">',
  ]) {
    expect(findLateErrors(fine), fine).toEqual([]);
  }
});

test('no example adds an error to the page along with its element', () => {
  const files = execFileSync(
    'git',
    ['ls-files', 'apps/website/content/*.mdx', 'apps/website/content/*.tsx', 'skills/*.md'],
    { cwd: ROOT, encoding: 'utf8' },
  )
    .trim()
    .split('\n');

  const found = files.flatMap((file) =>
    findLateErrors(readFileSync(`${ROOT}${file}`, 'utf8')).map((match) => `${file}: ${match}`),
  );

  expect(files.length).toBeGreaterThan(20);
  expect(found).toEqual([]);
});

test('the error of a text that is not a number goes away with a number', async ({ page }) => {
  await openPage(page, 'docs/components/input-number/');
  const length = page.getByRole('spinbutton', { exact: true, name: 'Length' });
  const field = page.locator('.jarl-field', { has: length });
  const error = field.locator('.jarl-field-error');

  await expect(error).toBeEmpty();
  await length.pressSequentially('-');
  await length.blur();
  await expect(error).toHaveText('Enter a number, such as 12.5.');
  await expect(length).toHaveAccessibleDescription('Enter a number, such as 12.5.');

  await length.press('ControlOrMeta+a');
  await length.pressSequentially('12');
  await expect(error).toBeEmpty();
});

// Where the comma is the decimal separator, `1,000` would be 1.
for (const locale of ['en-US', 'es-ES']) {
  test.describe(`the example of a number out of the limits, in ${locale}`, () => {
    test.use({ locale });

    test('says what is wrong, and sends only a number within them', async ({ page }) => {
      await openPage(page, 'docs/components/input-number/');
      const amount = page.getByRole('spinbutton', { exact: true, name: 'Amount' });
      const form = page.locator('form', { has: amount });
      const error = form.locator('.jarl-field-error');

      for (const [text, value, message] of [
        ['5000', '5000', 'You can send 1,000 at most.'],
        ['0', '0', 'You can send 1 or more.'],
        ['-', '-', 'Enter a number, such as 250.'],
      ]) {
        await amount.fill(text);
        await expect(error).toBeEmpty();
        await amount.press('Enter');
        await expect(error).toHaveText(message);
        await expect(amount).toHaveValue(value);
        await expect(form.getByRole('status')).toBeEmpty();
        // The error is in the page by now, so the button does not move under the pointer.
        await form.getByRole('button', { name: 'Send' }).click();
        await expect(amount).toBeFocused();
        await expect(form.getByRole('status')).toBeEmpty();
      }

      // Sent by code, with the focus still in the field: the error and the mark of the field go together.
      await amount.fill('0');
      await expect(amount).toHaveAttribute('aria-invalid', 'false');
      await form.evaluate((element: HTMLFormElement) => element.requestSubmit());
      await expect(error).toHaveText('You can send 1 or more.');
      await expect(amount).toHaveAttribute('aria-invalid', 'true');

      await amount.fill('1,000');
      await form.getByRole('button', { name: 'Send' }).click();
      await expect(form.getByRole('status')).toHaveText('1000 sent.');
      await expect(error).toBeEmpty();
    });
  });
}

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
