import { fireEvent, render, screen } from '@testing-library/react';
import { type ChangeEvent, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Input } from './Input';

const getForm = () => screen.getByTestId('form') as HTMLFormElement;
const getInput = (name: string) => screen.getByRole('textbox', { name }) as HTMLInputElement;

/**
 * What react-hook-form's `register(name)` returns: an uncontrolled field. It keeps the element from the
 * callback ref and reads `event.target.value` on change.
 */
const createRegister = () => {
  const elements = new Map<string, HTMLInputElement>();
  const values = new Map<string, string>();

  const register = (name: string) => ({
    name,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      values.set(event.target.name, event.target.value);
    },
    ref: (element: HTMLInputElement | null) => {
      if (element) {
        elements.set(name, element);
      }
    },
  });

  return { elements, register, values };
};

/** A ref callback created on every render, as `register(name).ref` can be. */
const InlineRefField = ({
  label,
  onRef,
}: {
  label: string;
  onRef: (element: HTMLInputElement | null) => void;
}) => <Input aria-label={label} ref={(element) => onRef(element)} />;

/** A `Controller`-style field: a string value and an `onChange(value)`. */
const ControllerLike = () => {
  const [value, setValue] = useState('');

  return (
    <>
      <Input aria-label="Email" name="email" onValueChange={setValue} value={value} />
      <output data-testid="value">{value}</output>
    </>
  );
};

/** What Formik's `getFieldProps(name)` returns: a controlled field. */
const FormikLikeField = ({ name }: { name: string }) => {
  const [values, setValues] = useState<Record<string, string>>({});

  return (
    <>
      <Input
        aria-label={name}
        name={name}
        onChange={(event) => setValues((current) => ({ ...current, [name]: event.target.value }))}
        value={values[name] ?? ''}
      />
      <output data-testid="value">{values[name] ?? ''}</output>
    </>
  );
};

describe('Input in forms', () => {
  it('sends its value, and leaves a disabled input out unless it stays focusable', () => {
    render(
      <form data-testid="form">
        <Input aria-label="Name" defaultValue="Ada" name="name" />
        <Input aria-label="Disabled" defaultValue="x" disabled name="disabled" />
        <Input aria-label="Focusable" defaultValue="y" disabled focusable name="focusable" />
      </form>,
    );

    const data = new FormData(getForm());

    expect(data.get('name')).toBe('Ada');
    expect(data.has('disabled')).toBe(false);
    expect(data.get('focusable')).toBe('y');
  });

  it('goes back to defaultValue on form.reset()', () => {
    render(
      <form data-testid="form">
        <Input aria-label="Name" defaultValue="Ada" name="name" />
      </form>,
    );

    fireEvent.change(getInput('Name'), { target: { value: 'Grace' } });
    getForm().reset();

    expect(getInput('Name').value).toBe('Ada');
  });

  it('works with a register-style field (uncontrolled, ref and onChange)', () => {
    const { elements, register, values } = createRegister();

    render(<Input aria-label="Name" {...register('name')} />);

    fireEvent.change(getInput('Name'), { target: { value: 'Ada' } });

    expect(elements.get('name')).toBe(getInput('Name'));
    expect(values.get('name')).toBe('Ada');
  });

  it('works with a Formik-style field (controlled, value and onChange)', () => {
    render(<FormikLikeField name="city" />);

    fireEvent.change(getInput('city'), { target: { value: 'Girona' } });

    expect(getInput('city').value).toBe('Girona');
    expect(screen.getByTestId('value').textContent).toBe('Girona');
  });

  it('takes part in constraint validation with required', () => {
    render(
      <form data-testid="form">
        <Input aria-label="Name" name="name" required />
      </form>,
    );

    expect(getForm().checkValidity()).toBe(false);

    fireEvent.change(getInput('Name'), { target: { value: 'Ada' } });

    expect(getForm().checkValidity()).toBe(true);
  });

  it('calls onBlur with the native event', () => {
    const onBlur = vi.fn();

    render(<Input aria-label="Name" name="name" onBlur={onBlur} />);

    fireEvent.blur(getInput('Name'));

    expect(onBlur).toHaveBeenCalledWith(expect.objectContaining({ type: 'blur' }));
  });

  it('keeps a value written on the element from outside (setValue, reset)', () => {
    const { elements, register } = createRegister();

    render(<Input aria-label="Name" {...register('name')} />);

    const element = elements.get('name') as HTMLInputElement;

    element.value = 'Grace';

    expect(getInput('Name').value).toBe('Grace');
  });

  it('keeps the ref on the input when it changes on every render', () => {
    const elements: (HTMLInputElement | null)[] = [];
    const onRef = (element: HTMLInputElement | null) => void elements.push(element);

    const { rerender } = render(<InlineRefField label="Name" onRef={onRef} />);

    rerender(<InlineRefField label="Full name" onRef={onRef} />);

    expect(elements.at(-1)).toBe(getInput('Full name'));
  });

  it('works with a Controller-style field (value and onChange(value))', () => {
    render(<ControllerLike />);

    fireEvent.change(getInput('Email'), { target: { value: 'ada@example.com' } });

    expect(getInput('Email').value).toBe('ada@example.com');
    expect(screen.getByTestId('value').textContent).toBe('ada@example.com');
  });
});
