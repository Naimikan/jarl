import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { InputNumber } from './InputNumber';

const getForm = () => screen.getByTestId('form') as HTMLFormElement;
// The field follows the reset in a microtask, after the form's own handlers.
const resetForm = () =>
  act(async () => {
    fireEvent.reset(getForm());
    await new Promise((resolve) => setTimeout(resolve));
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

const Booking = () => {
  const [guests, setGuests] = useState<number | null>(2);

  return (
    <form data-testid="form">
      <InputNumber
        aria-label="Guests"
        locale="en-US"
        max={12}
        name="guests"
        onValueChange={setGuests}
        step={0.5}
        value={guests}
      />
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

  it('keeps a controlled value on form.reset(), also with a defaultValue, but not a text that is no number', async () => {
    const onValueChange = vi.fn();
    const field = (value: number | null) => (
      <form data-testid="form">
        <InputNumber
          aria-label="Guests"
          defaultValue={2}
          name="guests"
          onValueChange={onValueChange}
          value={value}
        />
      </form>
    );
    const { rerender } = render(field(5));

    await resetForm();
    expect(getField().value).toBe('5');
    expect(new FormData(getForm()).get('guests')).toBe('5');

    rerender(field(null));
    fireEvent.change(getField(), { target: { value: '-' } });
    expect(getField().value).toBe('-');

    await resetForm();
    expect(getField().value).toBe('');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  // React resets the form when its action ends, and the user may be typing by then.
  it.each([
    ['over the maximum', '200', '12'],
    ['with a decimal separator at the end', '1.', '1'],
  ])('does not touch a controlled number that is being typed: %s', async (_, text, final) => {
    render(<Booking />);
    fireEvent.focus(getField());
    fireEvent.change(getField(), { target: { value: text } });

    await resetForm();
    expect(getField().value).toBe(text);

    fireEvent.blur(getField());
    expect(Number(getField().value)).toBe(Number(final));
    expect(new FormData(getForm()).get('guests')).toBe(final);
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

  it('stops the form with keepOutOfRange while its number is out of the limits', async () => {
    render(
      <form data-testid="form">
        <InputNumber
          aria-label="Guests"
          defaultValue={2}
          keepOutOfRange
          locale="en-US"
          max={12}
          min={1}
          name="guests"
        />
      </form>,
    );
    const enter = (text: string) => {
      fireEvent.focus(getField());
      fireEvent.change(getField(), { target: { value: text } });
      fireEvent.blur(getField());
    };

    expect(getForm().checkValidity()).toBe(true);

    for (const text of ['500', '0']) {
      enter(text);
      expect(getForm().checkValidity()).toBe(false);
      expect(getField().validity.patternMismatch).toBe(true);
      expect(new FormData(getForm()).get('guests')).toBe(text);
    }

    enter('12');
    expect(getForm().checkValidity()).toBe(true);

    enter('500');
    await resetForm();
    expect(getField().value).toBe('2');
    expect(getForm().checkValidity()).toBe(true);
  });

  it.each(['defaultValue', 'value'])(
    'stops the form with keepOutOfRange for a number from %s',
    (name) => {
      const field = (max: number) => (
        <form data-testid="form">
          <InputNumber
            aria-label="Guests"
            keepOutOfRange
            max={max}
            name="guests"
            {...{ [name]: 15 }}
          />
        </form>
      );
      const { rerender } = render(field(20));

      expect(getForm().checkValidity()).toBe(true);

      rerender(field(12));
      expect(getForm().checkValidity()).toBe(false);
    },
  );

  // The browser does not check a read-only field, and the docs say so.
  it.each([
    ['read-only', { readOnly: true }],
    ['disabled and focusable', { disabled: true, focusable: true }],
  ])('submits the number that keepOutOfRange keeps in a %s field', (_, lock) => {
    const field = (props?: object) => (
      <form data-testid="form">
        <InputNumber aria-label="Guests" keepOutOfRange max={12} name="guests" {...props} />
      </form>
    );
    const { rerender } = render(field());

    fireEvent.focus(getField());
    fireEvent.change(getField(), { target: { value: '500' } });
    rerender(field(lock));
    fireEvent.blur(getField());

    expect(getField().value).toBe('500');
    expect(getForm().checkValidity()).toBe(true);
    expect(new FormData(getForm()).get('guests')).toBe('500');
  });

  it('works with a Controller-style field (value and onChange(value))', () => {
    render(<ControllerLike />);

    fireEvent.change(getField(), { target: { value: '4' } });

    expect(screen.getByTestId('value').textContent).toBe('4');
    expect(new FormData(getForm()).get('guests')).toBe('4');
  });
});
