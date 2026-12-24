import { fireEvent, render, screen } from '@testing-library/react';
import { type ChangeEvent, type FocusEvent, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Checkbox } from './Checkbox';

const getForm = () => screen.getByTestId('form') as HTMLFormElement;
const getInput = (name: RegExp | string) =>
  screen.getByRole('checkbox', { name }) as HTMLInputElement;

/**
 * What react-hook-form's `register(name)` returns: an uncontrolled field. It keeps the element from the
 * callback ref, reads `event.target.checked` on change, and writes `element.checked` itself on `reset`.
 */
const createRegister = () => {
  const elements = new Map<string, HTMLInputElement>();
  const values = new Map<string, boolean>();
  const onBlur = vi.fn();

  const register = (name: string) => ({
    name,
    onBlur: (event: FocusEvent<HTMLInputElement>) => onBlur(event.target.name),
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      values.set(event.target.name, event.target.checked);
    },
    ref: (element: HTMLInputElement | null) => {
      if (element) {
        elements.set(name, element);
      }
    },
  });

  const reset = (name: string, checked: boolean) => {
    const element = elements.get(name);

    if (element) {
      element.checked = checked;
    }

    values.set(name, checked);
  };

  return { elements, onBlur, register, reset, values };
};

/** What Formik's `getFieldProps({ name, type: 'checkbox' })` returns: a controlled field. */
const FormikLikeField = ({ name }: { name: string }) => {
  const [values, setValues] = useState<Record<string, boolean>>({});

  const field = {
    checked: Boolean(values[name]),
    name,
    onBlur: () => {},
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const { checked, name: fieldName, type } = event.target;

      setValues((current) => ({ ...current, [fieldName]: type === 'checkbox' ? checked : false }));
    },
  };

  return (
    <>
      <Checkbox {...field}>Accept</Checkbox>
      <output data-testid="value">{String(values[name] ?? false)}</output>
    </>
  );
};

/** A `Controller`-style field: a boolean value and an `onChange(value)`. */
const ControllerLike = () => {
  const [value, setValue] = useState(false);

  return (
    <Checkbox checked={value} name="terms" onCheckedChange={setValue}>
      Terms
    </Checkbox>
  );
};

describe('Checkbox in forms', () => {
  describe('native form data', () => {
    it('sends "on" when checked without a value, and nothing when unchecked', () => {
      render(
        <form data-testid="form">
          <Checkbox defaultChecked name="terms">
            Terms
          </Checkbox>
          <Checkbox name="news">News</Checkbox>
        </form>,
      );

      const data = new FormData(getForm());

      expect(data.get('terms')).toBe('on');
      expect(data.has('news')).toBe(false);
    });

    it('sends one value per checked checkbox that shares a name', () => {
      render(
        <form data-testid="form">
          <Checkbox defaultChecked name="contact" value="email">
            Email
          </Checkbox>
          <Checkbox name="contact" value="phone">
            Phone
          </Checkbox>
          <Checkbox defaultChecked name="contact" value="post">
            Post
          </Checkbox>
        </form>,
      );

      expect(new FormData(getForm()).getAll('contact')).toEqual(['email', 'post']);
    });

    it('leaves a disabled checkbox out of the data, but keeps a focusable disabled one', () => {
      render(
        <form data-testid="form">
          <Checkbox defaultChecked disabled name="disabled">
            Disabled
          </Checkbox>
          <Checkbox defaultChecked disabled focusable name="focusable">
            Focusable
          </Checkbox>
        </form>,
      );

      const data = new FormData(getForm());

      expect(data.has('disabled')).toBe(false);
      expect(data.get('focusable')).toBe('on');
    });

    it('sends the checked state, not the mixed one, when indeterminate', () => {
      render(
        <form data-testid="form">
          <Checkbox indeterminate name="all">
            All
          </Checkbox>
        </form>,
      );

      expect(new FormData(getForm()).has('all')).toBe(false);
    });

    it('restores defaultChecked on form.reset()', () => {
      render(
        <form data-testid="form">
          <Checkbox defaultChecked name="terms">
            Terms
          </Checkbox>
        </form>,
      );
      const checkbox = getInput('Terms');

      fireEvent.click(checkbox);
      expect(checkbox.checked).toBe(false);

      getForm().reset();

      expect(checkbox.checked).toBe(true);
    });

    it('takes part in constraint validation with required', () => {
      render(
        <form data-testid="form">
          <Checkbox name="terms" required>
            Terms
          </Checkbox>
        </form>,
      );

      expect(getForm().checkValidity()).toBe(false);

      fireEvent.click(getInput('Terms'));

      expect(getForm().checkValidity()).toBe(true);
    });

    it('does not block the form with a required checkbox nobody can check', () => {
      const { rerender } = render(
        <form data-testid="form">
          <Checkbox disabled focusable name="terms" required>
            Terms
          </Checkbox>
        </form>,
      );

      expect(getForm().checkValidity()).toBe(true);

      rerender(
        <form data-testid="form">
          <Checkbox focusable name="terms" required>
            Terms
          </Checkbox>
        </form>,
      );

      expect(getForm().checkValidity()).toBe(false);
    });
  });

  describe('uncontrolled field (react-hook-form register)', () => {
    it('receives the input through the ref and reads its state on change and blur', () => {
      const form = createRegister();
      render(<Checkbox {...form.register('terms')}>Terms</Checkbox>);
      const checkbox = getInput('Terms');

      expect(form.elements.get('terms')).toBe(checkbox);

      fireEvent.click(checkbox);
      fireEvent.blur(checkbox);

      expect(form.values.get('terms')).toBe(true);
      expect(form.onBlur).toHaveBeenCalledWith('terms');
    });

    it('keeps the state the library writes on the element (reset, setValue)', () => {
      const form = createRegister();
      const { rerender } = render(<Checkbox {...form.register('terms')}>Terms</Checkbox>);
      const checkbox = getInput('Terms');

      form.reset('terms', true);
      rerender(<Checkbox {...form.register('terms')}>Terms</Checkbox>);

      expect(checkbox.checked).toBe(true);

      fireEvent.click(checkbox);

      expect(form.values.get('terms')).toBe(false);
    });

    it('still gets the element when the ref changes on every render', () => {
      const form = createRegister();
      const { rerender } = render(<Checkbox {...form.register('terms')}>Terms</Checkbox>);

      rerender(<Checkbox {...form.register('terms')}>Terms</Checkbox>);
      rerender(<Checkbox {...form.register('terms')}>Terms</Checkbox>);

      expect(form.elements.get('terms')).toBe(getInput('Terms'));
    });
  });

  describe('controlled field (Formik getFieldProps, a Controller)', () => {
    it('updates the library state from the native change event', () => {
      render(<FormikLikeField name="terms" />);
      const checkbox = getInput('Accept');

      fireEvent.click(checkbox);

      expect(checkbox.checked).toBe(true);
      expect(screen.getByTestId('value').textContent).toBe('true');

      fireEvent.click(checkbox);

      expect(checkbox.checked).toBe(false);
      expect(screen.getByTestId('value').textContent).toBe('false');
    });

    it('works with a value and onChange(checked) pair, as a Controller field', () => {
      render(<ControllerLike />);
      const checkbox = getInput('Terms');

      fireEvent.click(checkbox);

      expect(checkbox.checked).toBe(true);
    });
  });
});
