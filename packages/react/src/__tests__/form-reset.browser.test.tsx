import { render } from '@testing-library/react';
import { Activity, type ComponentProps, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { Checkbox } from '@/components/checkbox';
import { Input } from '@/components/input';
import { InputNumber } from '@/components/input-number';
import { Radio, RadioGroup } from '@/components/radio';
import { Switch } from '@/components/switch';
import { Textarea } from '@/components/textarea';

/*
 * With a real press of the reset button: `form.reset()` from a script runs the microtasks at another time,
 * and passed while the button failed.
 */
const Form = (props: ComponentProps<'form'>) => (
  <form {...props}>
    <Checkbox name="terms">Terms</Checkbox>
    <Switch name="news">News</Switch>
    <RadioGroup aria-label="Plan" defaultValue="free" name="plan">
      <Radio value="free">Free</Radio>
      <Radio value="pro">Pro</Radio>
    </RadioGroup>
    <Input aria-label="Name" defaultValue="Ada" name="name" />
    <Textarea aria-label="Notes" defaultValue="Vegan" name="notes" />
    <InputNumber aria-label="Guests" defaultValue={2} name="guests" />
    <button type="reset">Reset</button>
  </form>
);

const INITIAL = { guests: '2', name: 'Ada', notes: 'Vegan', plan: 'free' };
const CHANGED = {
  guests: '7',
  name: 'Grace',
  news: 'on',
  notes: 'None',
  plan: 'pro',
  terms: 'on',
};

const getData = () =>
  Object.fromEntries(new FormData(document.querySelector('form') as HTMLFormElement));

const changeAll = async () => {
  await page.getByRole('checkbox', { name: 'Terms' }).click();
  await page.getByRole('switch', { name: 'News' }).click();
  await page.getByRole('radio', { name: 'Pro' }).click();
  await userEvent.fill(page.getByRole('textbox', { name: 'Name' }), 'Grace');
  await userEvent.fill(page.getByRole('textbox', { name: 'Notes' }), 'None');
  await userEvent.fill(page.getByRole('spinbutton', { name: 'Guests' }), '7');
  expect(getData()).toEqual(CHANGED);
};

const pressReset = async () => {
  await page.getByRole('button', { name: 'Reset' }).click();
  // Longer than any field takes to follow the form.
  await new Promise((resolve) => setTimeout(resolve, 50));
};

const Hiding = () => {
  const [shown, setShown] = useState(true);

  return (
    <>
      <Activity mode={shown ? 'visible' : 'hidden'}>
        <Form onReset={() => setShown(false)} />
      </Activity>
      <button onClick={() => setShown(true)} type="button">
        Show
      </button>
    </>
  );
};

describe('The reset button of a form', () => {
  it('takes every field back to its first value', async () => {
    render(<Form />);

    await changeAll();
    await pressReset();
    expect(getData()).toEqual(INITIAL);
    await expect.element(page.getByRole('spinbutton')).toHaveValue('2');
  });

  it('changes nothing when onReset cancels it', async () => {
    render(<Form onReset={(event) => event.preventDefault()} />);

    await changeAll();
    await pressReset();
    expect(getData()).toEqual(CHANGED);
    await expect.element(page.getByRole('spinbutton')).toHaveValue('7');
  });

  it('changes nothing when a listener on the document cancels it', async () => {
    document.addEventListener('reset', (event) => event.preventDefault(), { once: true });
    render(<Form />);

    await changeAll();
    await pressReset();
    expect(getData()).toEqual(CHANGED);
  });

  it('still works when onReset hides the form, which runs the cleanup of its effects', async () => {
    render(<Hiding />);

    await changeAll();
    await pressReset();
    await page.getByRole('button', { name: 'Show' }).click();
    expect(getData()).toEqual(INITIAL);
  });

  it('follows the first of two resets when only the second is cancelled', async () => {
    let resets = 0;

    render(
      <Form
        onReset={(event) => {
          resets += 1;

          if (resets === 2) {
            event.preventDefault();
          }
        }}
      />,
    );

    await changeAll();
    document.querySelector('form')?.reset();
    document.querySelector('form')?.reset();
    expect(resets).toBe(2);
    await expect.poll(getData).toEqual(INITIAL);
  });

  it('still works when onReset stops the event', async () => {
    render(<Form onReset={(event) => event.stopPropagation()} />);

    await changeAll();
    await pressReset();
    expect(getData()).toEqual(INITIAL);
  });
});
