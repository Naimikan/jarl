import { expect, test } from '@playwright/test';

import { openPage } from './pages';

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
