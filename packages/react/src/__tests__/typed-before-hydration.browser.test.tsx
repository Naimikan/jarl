import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, onTestFinished } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { Checkbox } from '@/components/checkbox';
import { Input } from '@/components/input';
import { InputNumber } from '@/components/input-number';
import { NativeSelect } from '@/components/native-select';
import { Radio, RadioGroup } from '@/components/radio';
import { Switch } from '@/components/switch';
import { Textarea } from '@/components/textarea';

/*
 * On a slow connection, the HTML of the server can be used before React hydrates it. Uncontrolled fields,
 * because React itself undoes the change of a controlled one, and of a `<textarea>` with a `defaultValue`.
 */
const Form = () => (
  <form>
    <Checkbox name="terms">Terms</Checkbox>
    <Switch name="news">News</Switch>
    <RadioGroup aria-label="Plan" defaultValue="free" name="plan">
      <Radio value="free">Free</Radio>
      <Radio value="pro">Pro</Radio>
    </RadioGroup>
    <Input aria-label="Name" defaultValue="Ada" name="name" />
    <Textarea aria-label="Notes" name="notes" />
    <InputNumber aria-label="Guests" defaultValue={2} name="guests" />
    <InputNumber aria-label="Rooms" name="rooms" />
    <NativeSelect aria-label="Meal" defaultValue="fish" name="meal">
      <option value="meat">Meat</option>
      <option value="fish">Fish</option>
    </NativeSelect>
  </form>
);

const getData = () =>
  Object.fromEntries(new FormData(document.querySelector('form') as HTMLFormElement));

describe('A field changed before the page hydrates', () => {
  it('keeps the change', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => container.remove());
    container.innerHTML = renderToString(<Form />);

    await page.getByRole('checkbox', { name: 'Terms' }).click();
    await page.getByRole('switch', { name: 'News' }).click();
    await page.getByRole('radio', { name: 'Pro' }).click();
    await userEvent.fill(page.getByRole('textbox', { name: 'Name' }), 'Grace');
    await userEvent.fill(page.getByRole('textbox', { name: 'Notes' }), 'None');
    await userEvent.fill(page.getByRole('spinbutton', { name: 'Guests' }), '7');
    await userEvent.fill(page.getByRole('spinbutton', { name: 'Rooms' }), '3');
    await userEvent.selectOptions(page.getByRole('combobox', { name: 'Meal' }), 'meat');

    const root = await act(async () => hydrateRoot(container, <Form />));

    onTestFinished(() => act(() => root.unmount()));
    await expect.element(page.getByRole('spinbutton', { name: 'Guests' })).toHaveValue('7');
    await expect.element(page.getByRole('spinbutton', { name: 'Rooms' })).toHaveValue('3');
    expect(getData()).toEqual({
      guests: '7',
      meal: 'meat',
      name: 'Grace',
      news: 'on',
      notes: 'None',
      plan: 'pro',
      rooms: '3',
      terms: 'on',
    });
  });

  it('keeps the focus and the selection in a number', async () => {
    const container = document.body.appendChild(document.createElement('div'));
    onTestFinished(() => container.remove());
    container.innerHTML = renderToString(<Form />);

    const rooms = page.getByRole('spinbutton', { name: 'Rooms' });

    await rooms.click();
    await userEvent.keyboard('1234{ArrowLeft}{Shift>}{ArrowLeft}{/Shift}');

    const root = await act(async () => hydrateRoot(container, <Form />));

    onTestFinished(() => act(() => root.unmount()));

    const field = rooms.element() as HTMLInputElement;

    await expect.element(rooms).toHaveFocus();
    await expect.element(rooms).toHaveAttribute('aria-valuenow', '1234');
    expect([field.selectionStart, field.selectionEnd]).toEqual([2, 3]);

    await userEvent.keyboard('5');
    await expect.element(rooms).toHaveValue('1254');
  });
});
