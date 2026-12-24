import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { InputNumber } from './InputNumber';

const getForm = () => screen.getByTestId('form') as HTMLFormElement;
// The field follows the reset in a microtask, after the form's own handlers.
const resetForm = () =>
  act(async () => {
    fireEvent.reset(getForm());
    await Promise.resolve();
  });

const getField = () => screen.getByRole('spinbutton') as HTMLInputElement;

const ControllerLike = () => {
  const [value, setValue] = useState<number | null>(null);

  return (
    <form data-testid="form">
      <InputNumber aria-label="Guests" name="guests" onValueChange={setValue} value={value} />
      <output data-testid="value">{String(value)}</output>
    </form>
  );
};

describe('InputNumber in forms', () => {
  it('submits the plain number through a hidden input, not the formatted text', () => {
    render(
      <form data-testid="form">
        <InputNumber
          aria-label="Price"
          defaultValue={1234.5}
          format={{ style: 'currency', currency: 'EUR' }}
          name="price"
        />
      </form>,
    );

    const data = new FormData(getForm());

    expect(data.getAll('price')).toEqual(['1234.5']);
    expect(getField().hasAttribute('name')).toBe(false);
  });

  it('submits an empty string for an empty field, and nothing without name', () => {
    const { container } = render(
      <form data-testid="form">
        <InputNumber aria-label="Guests" name="guests" />
        <InputNumber aria-label="Unnamed" />
      </form>,
    );

    expect(new FormData(getForm()).get('guests')).toBe('');
    expect(container.querySelectorAll('input[type="hidden"]')).toHaveLength(1);
  });

  it('leaves a disabled field out, unless it stays focusable', () => {
    render(
      <form data-testid="form">
        <InputNumber aria-label="A" defaultValue={1} disabled name="a" />
        <InputNumber aria-label="B" defaultValue={2} disabled focusable name="b" />
      </form>,
    );

    const data = new FormData(getForm());

    expect(data.has('a')).toBe(false);
    expect(data.get('b')).toBe('2');
  });

  it('passes form to the hidden input', () => {
    const { container } = render(<InputNumber aria-label="Guests" form="booking" name="guests" />);

    expect(container.querySelector('input[type="hidden"]')?.getAttribute('form')).toBe('booking');
  });

  it('follows the typed number', () => {
    render(
      <form data-testid="form">
        <InputNumber aria-label="Guests" name="guests" />
      </form>,
    );

    fireEvent.change(getField(), { target: { value: '7' } });

    expect(new FormData(getForm()).get('guests')).toBe('7');
  });

  it('goes back to defaultValue on form.reset(), and reports it', async () => {
    const onValueChange = vi.fn();

    render(
      <form data-testid="form">
        <InputNumber
          aria-label="Guests"
          defaultValue={2}
          name="guests"
          onValueChange={onValueChange}
        />
      </form>,
    );

    fireEvent.keyDown(getField(), { key: 'ArrowUp' });
    expect(getField().value).toBe('3');

    await resetForm();

    expect(getField().value).toBe('2');
    expect(new FormData(getForm()).get('guests')).toBe('2');
    expect(onValueChange).toHaveBeenLastCalledWith(2, expect.objectContaining({ reason: 'reset' }));
  });

  it('follows the reset of the form named in form, outside it', async () => {
    render(
      <>
        <form data-testid="form" id="booking" />
        <InputNumber aria-label="Guests" defaultValue={2} form="booking" name="guests" />
      </>,
    );

    fireEvent.keyDown(getField(), { key: 'ArrowUp' });
    expect(new FormData(getForm()).get('guests')).toBe('3');

    await resetForm();

    expect(getField().value).toBe('2');
  });

  it('keeps the value when onReset cancels the reset', async () => {
    render(
      <form data-testid="form" onReset={(event) => event.preventDefault()}>
        <InputNumber aria-label="Guests" defaultValue={2} name="guests" />
      </form>,
    );

    fireEvent.keyDown(getField(), { key: 'ArrowUp' });

    await resetForm();

    expect(getField().value).toBe('3');
  });

  it('takes part in constraint validation with required', () => {
    render(
      <form data-testid="form">
        <InputNumber aria-label="Guests" name="guests" required />
      </form>,
    );

    expect(getForm().checkValidity()).toBe(false);

    fireEvent.change(getField(), { target: { value: '3' } });

    expect(getForm().checkValidity()).toBe(true);
  });

  it('stops the form while its text is not a number, until it is fixed or reset', async () => {
    render(
      <form data-testid="form">
        <InputNumber aria-label="Guests" locale="en-US" name="guests" />
      </form>,
    );
    const enter = (text: string) => {
      fireEvent.focus(getField());
      fireEvent.change(getField(), { target: { value: text } });
      fireEvent.blur(getField());
    };

    enter('1.2.3');
    expect(getForm().checkValidity()).toBe(false);
    expect(new FormData(getForm()).get('guests')).toBe('');

    enter('12');
    expect(getForm().checkValidity()).toBe(true);

    enter('-');
    expect(getForm().checkValidity()).toBe(false);

    await resetForm();
    expect(getField().value).toBe('');
    expect(getForm().checkValidity()).toBe(true);
  });

  it('works with a Controller-style field (value and onChange(value))', () => {
    render(<ControllerLike />);

    fireEvent.change(getField(), { target: { value: '4' } });

    expect(screen.getByTestId('value').textContent).toBe('4');
    expect(new FormData(getForm()).get('guests')).toBe('4');
  });
});
