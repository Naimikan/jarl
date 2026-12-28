import { act, fireEvent, render, screen } from '@testing-library/react';
import { useActionState, useState } from 'react';
import { describe, expect, it } from 'vitest';

import { Checkbox } from '@/components/checkbox';
import { Input } from '@/components/input';
import { InputNumber } from '@/components/input-number';

import { useField } from '../hooks/useField';
import { Field } from './Field';
import { FieldError } from './FieldError';
import { FieldLabel } from './FieldLabel';

const getForm = () => screen.getByTestId('form') as HTMLFormElement;
const getError = () => document.querySelector('.jarl-field-error')?.textContent;

const Country = () => (
  <select {...useField({ name: 'country' })}>
    <option>Norway</option>
  </select>
);

/** The message of the browser, shown in the Field. */
const NativeValidation = () => {
  const [error, setError] = useState('');

  return (
    <form data-testid="form">
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input
          invalid={error !== ''}
          name="name"
          onInvalid={(event) => {
            event.preventDefault();
            setError(event.currentTarget.validationMessage || 'Write your name.');
          }}
          onValueChange={() => setError('')}
          required
        />
        <FieldError>{error}</FieldError>
      </Field>
    </form>
  );
};

const validate = (_: string, data: FormData) =>
  data.get('name') === 'admin' ? 'That name is taken.' : '';

const ActionForm = () => {
  const [error, submit] = useActionState(validate, '');

  return (
    <form action={submit} data-testid="form">
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input defaultValue="admin" invalid={error !== ''} name="name" />
        <FieldError>{error}</FieldError>
      </Field>
    </form>
  );
};

describe('Field in forms', () => {
  it('adds nothing to what the form sends, and resets with it', () => {
    render(
      <form data-testid="form">
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input defaultValue="Ada" name="name" />
        </Field>
        <Field>
          <FieldLabel>Seats</FieldLabel>
          <InputNumber defaultValue={2} name="seats" />
        </Field>
        <Field>
          <Checkbox defaultChecked name="terms">
            I accept
          </Checkbox>
        </Field>
        <Field>
          <FieldLabel>Country</FieldLabel>
          <Country />
        </Field>
      </form>,
    );
    const entries = () => Object.fromEntries(new FormData(getForm()));
    const initial = { country: 'Norway', name: 'Ada', seats: '2', terms: 'on' };

    expect(entries()).toEqual(initial);
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Grace' } });
    expect(entries()).toEqual({ ...initial, name: 'Grace' });
    act(() => getForm().reset());
    expect(entries()).toEqual(initial);
  });

  it("shows the browser's validation", () => {
    render(<NativeValidation />);

    act(() => {
      getForm().checkValidity();
    });
    expect(getError()).not.toBe('');
    expect(screen.getByLabelText('Name').getAttribute('aria-invalid')).toBe('true');

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } });
    expect(getError()).toBe('');
    expect(screen.getByLabelText('Name').hasAttribute('aria-invalid')).toBe(false);
  });

  it('shows the error of an action', async () => {
    render(<ActionForm />);
    await act(async () => fireEvent.submit(getForm()));

    expect(getError()).toBe('That name is taken.');
  });
});
