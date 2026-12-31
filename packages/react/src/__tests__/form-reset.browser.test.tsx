import { render } from '@testing-library/react';
import { Activity, type ComponentProps, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { Checkbox } from '@/components/checkbox';
import { Input } from '@/components/input';
import { InputNumber } from '@/components/input-number';
import { NativeSelect } from '@/components/native-select';
import { Radio, RadioGroup } from '@/components/radio';
import { Switch } from '@/components/switch';
import { Textarea } from '@/components/textarea';

/*
 * With a real press of the reset button: `form.reset()` from a script runs the microtasks at another time,
 * and passed while the button failed.
 */
const Fields = ({ form }: { form?: string }) => (
  <>
    <Checkbox form={form} name="terms">
      Terms
    </Checkbox>
    <Switch form={form} name="news">
      News
    </Switch>
    <RadioGroup aria-label="Plan" defaultValue="free" name="plan">
      <Radio form={form} value="free">
        Free
      </Radio>
      <Radio form={form} value="pro">
        Pro
      </Radio>
    </RadioGroup>
    <Input aria-label="Name" defaultValue="Ada" form={form} name="name" />
    <Textarea aria-label="Notes" defaultValue="Vegan" form={form} name="notes" />
    <InputNumber aria-label="Guests" defaultValue={2} form={form} name="guests" />
    <NativeSelect aria-label="Meal" defaultValue="fish" form={form} name="meal">
      <option value="meat">Meat</option>
      <option value="fish">Fish</option>
    </NativeSelect>
  </>
);

const Form = (props: ComponentProps<'form'>) => (
  <form {...props}>
    <Fields />
    <button type="reset">Reset</button>
  </form>
);

const LateForm = () => {
  const [mounted, setMounted] = useState(false);

  return (
    <>
      <Fields form="booking" />
      <button onClick={() => setMounted((previous) => !previous)} type="button">
        Toggle the form
      </button>
      {mounted && (
        <form id="booking">
          <button type="reset">Reset</button>
        </form>
      )}
    </>
  );
};

/** The effects of the fields run before the one that puts their container in the page. */
const LatePortal = () => {
  const [container] = useState(() => document.createElement('div'));

  useEffect(() => {
    document.body.append(container);

    return () => container.remove();
  }, [container]);

  return (
    <>
      {createPortal(<Fields form="booking" />, container)}
      <form id="booking">
        <button type="reset">Reset</button>
      </form>
    </>
  );
};

const INITIAL = { guests: '2', meal: 'fish', name: 'Ada', notes: 'Vegan', plan: 'free' };
const CHANGED = {
  guests: '7',
  meal: 'meat',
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
  await userEvent.selectOptions(page.getByRole('combobox', { name: 'Meal' }), 'meat');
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

  it('takes back the fields of a form that is mounted after them, and mounted again', async () => {
    render(<LateForm />);

    const toggle = page.getByRole('button', { name: 'Toggle the form' });

    await toggle.click();
    await changeAll();
    await pressReset();
    expect(getData()).toEqual(INITIAL);

    await toggle.click();
    await toggle.click();
    await changeAll();
    await pressReset();
    expect(getData()).toEqual(INITIAL);
  });

  it('takes back the fields of a portal that enters the page after them', async () => {
    render(<LatePortal />);

    await changeAll();
    await pressReset();
    expect(getData()).toEqual(INITIAL);
  });

  it('takes back the fields of a form in a shadow root', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = host.attachShadow({ mode: 'open' });
    const { unmount } = render(<Form />, { container: root as unknown as HTMLElement });
    const form = root.querySelector('form') as HTMLFormElement;

    await userEvent.fill(page.getByRole('spinbutton', { name: 'Guests' }), '7');
    expect(new FormData(form).get('guests')).toBe('7');
    await pressReset();
    expect(new FormData(form).get('guests')).toBe('2');

    unmount();
    host.remove();
  });

  it('leaves the fields of another form alone', async () => {
    render(
      <>
        <Form />
        <form>
          <button type="reset">Clear the search</button>
        </form>
      </>,
    );

    await changeAll();
    await page.getByRole('button', { name: 'Clear the search' }).click();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(getData()).toEqual(CHANGED);
  });

  it('still works when onReset stops the event', async () => {
    render(<Form onReset={(event) => event.stopPropagation()} />);

    await changeAll();
    await pressReset();
    expect(getData()).toEqual(INITIAL);
  });
});
