import { act, render } from '@testing-library/react';
import { useActionState, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { Checkbox } from '@/components/checkbox';
import { Input } from '@/components/input';
import { InputNumber } from '@/components/input-number';
import { Radio, RadioGroup } from '@/components/radio';
import { Switch } from '@/components/switch';
import { Textarea } from '@/components/textarea';

/*
 * A form goes back to its first values when it is reset, and React resets it after each action too. A
 * controlled field has to show its state all the same.
 */
interface SubjectProps {
  /** What changes the state, besides the user. */
  changeOn?: 'action' | 'reset';
  initial: boolean;
}

const Form = ({ changeOn, initial }: SubjectProps) => {
  const [terms, setTerms] = useState(initial);
  const [news, setNews] = useState(initial);
  const [plan, setPlan] = useState(initial ? 'pro' : 'free');
  const [name, setName] = useState(initial ? 'Ada' : '');
  const [notes, setNotes] = useState(initial ? 'Vegan' : '');
  const [guests, setGuests] = useState(initial ? 5 : null);

  const change = () => {
    setTerms(!initial);
    setNews(!initial);
    setPlan(initial ? 'free' : 'pro');
    setName(initial ? '' : 'Ada');
    setNotes(initial ? '' : 'Vegan');
    setGuests(initial ? null : 5);
  };

  const [sent, send] = useActionState((_: string, data: FormData) => {
    if (changeOn === 'action') {
      change();
    }

    return [...data.keys()].join(' ');
  }, '');

  return (
    <form action={send} onReset={changeOn === 'reset' ? change : undefined}>
      <Checkbox checked={terms} name="terms" onCheckedChange={setTerms}>
        Terms
      </Checkbox>
      <Switch checked={news} name="news" onCheckedChange={setNews}>
        News
      </Switch>
      <RadioGroup aria-label="Plan" name="plan" onValueChange={setPlan} value={plan}>
        <Radio value="free">Free</Radio>
        <Radio value="pro">Pro</Radio>
      </RadioGroup>
      <Input
        aria-label="Name"
        name="name"
        onChange={(event) => setName(event.target.value)}
        value={name}
      />
      <Textarea aria-label="Notes" name="notes" onValueChange={setNotes} value={notes} />
      <InputNumber aria-label="Guests" name="guests" onValueChange={setGuests} value={guests} />
      <button type="submit">Send</button>
      <output>{sent}</output>
    </form>
  );
};

const terms = () => page.getByRole('checkbox', { name: 'Terms' });
const news = () => page.getByRole('switch', { name: 'News' });
const pro = () => page.getByRole('radio', { name: 'Pro' });
const nameInput = () => page.getByRole('textbox', { name: 'Name' });
const notesInput = () => page.getByRole('textbox', { name: 'Notes' });
const guestsInput = () => page.getByRole('spinbutton', { name: 'Guests' });
const resetForm = () => act(async () => document.querySelector('form')?.reset());

const sendForm = async () => {
  await page.getByRole('button', { name: 'Send' }).click();
  await expect.poll(() => page.getByRole('status').element().textContent).toContain('name');
};

const expectValues = async (on: boolean) => {
  await expect.element(nameInput()).toHaveValue(on ? 'Ada' : '');
  await expect.element(notesInput()).toHaveValue(on ? 'Vegan' : '');
  await expect.element(guestsInput()).toHaveValue(on ? '5' : '');

  for (const field of [terms(), news(), pro()]) {
    await (on ? expect.element(field).toBeChecked() : expect.element(field).not.toBeChecked());
  }
};

const changeAll = async (on: boolean) => {
  await terms().click();
  await news().click();
  await page.getByRole('radio', { name: on ? 'Pro' : 'Free' }).click();
  await (on ? userEvent.fill(nameInput(), 'Ada') : userEvent.clear(nameInput()));
  await (on ? userEvent.fill(notesInput(), 'Vegan') : userEvent.clear(notesInput()));
  await (on ? userEvent.fill(guestsInput(), '5') : userEvent.clear(guestsInput()));
};

describe.each([{ initial: false }, { initial: true }])(
  'controlled fields that start with $initial',
  ({ initial }) => {
    it('keep their state when the form is reset', async () => {
      render(<Form initial={initial} />);

      await changeAll(!initial);
      await resetForm();
      await expectValues(!initial);

      await changeAll(initial);
      await resetForm();
      await expectValues(initial);
    });

    it('keep their state after an action', async () => {
      render(<Form initial={initial} />);

      await changeAll(!initial);
      await sendForm();
      expect(page.getByRole('status').element().textContent).toBe(
        initial ? 'plan name notes guests' : 'terms news plan name notes guests',
      );
      await expectValues(!initial);
    });

    // React resets the form before the effects of the same update.
    it('take the state that the action sets', async () => {
      render(<Form changeOn="action" initial={initial} />);

      await sendForm();
      await expectValues(!initial);
    });

    it.each([
      ['a reset', resetForm],
      ['an action', () => sendForm()],
    ])('take the state that onReset sets, after %s', async (_, reset) => {
      render(<Form changeOn="reset" initial={initial} />);

      await reset();
      await expectValues(!initial);
    });
  },
);
