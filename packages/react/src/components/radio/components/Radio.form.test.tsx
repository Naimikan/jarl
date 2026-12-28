import { fireEvent, render, screen } from '@testing-library/react';
import { type ChangeEvent, useState } from 'react';
import { describe, expect, it } from 'vitest';

import { Radio } from './Radio';
import { RadioGroup } from './RadioGroup';

const getForm = () => screen.getByTestId('form') as HTMLFormElement;
const radio = (name: string) => screen.getByRole('radio', { name }) as HTMLInputElement;
const plan = () => new FormData(getForm()).get('plan');

const PLANS = ['free', 'pro', 'team'];

/**
 * What react-hook-form's `register(name)` does with radios: the same props on each one. It keeps their
 * elements, reads the one that is checked, and writes `element.checked` itself on `setValue` and `reset`.
 */
const createRegister = () => {
  const elements = new Set<HTMLInputElement>();
  let value: string | undefined;

  return {
    register: (name: string) => ({
      name,
      onBlur: () => {},
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        value = event.target.value;
      },
      ref: (element: HTMLInputElement | null) => {
        if (element) {
          elements.add(element);
        }
      },
    }),
    setValue: (next: string) => {
      for (const element of elements) {
        element.checked = element.value === next;
      }
    },
    getValue: () => value,
  };
};

/** The props of `register` on each radio. */
const RegisteredForm = ({ form }: { form: ReturnType<typeof createRegister> }) => (
  <form data-testid="form">
    <RadioGroup aria-label="Plan">
      {PLANS.map((each) => (
        <Radio key={each} {...form.register('plan')} value={each}>
          {each}
        </Radio>
      ))}
    </RadioGroup>
  </form>
);

/** What Formik's `getFieldProps({ name, type: 'radio', value })` returns, on each radio. */
const FormikLikeForm = () => {
  const [values, setValues] = useState<Record<string, string>>({ plan: 'free' });

  return (
    <form data-testid="form">
      <RadioGroup aria-label="Plan">
        {PLANS.map((each) => (
          <Radio
            checked={values.plan === each}
            key={each}
            name="plan"
            onChange={(event) => setValues({ [event.target.name]: event.target.value })}
            value={each}
          >
            {each}
          </Radio>
        ))}
      </RadioGroup>
    </form>
  );
};

/** What react-hook-form's `Controller` passes in `field`, on the group. */
const ControllerLikeForm = () => {
  const [value, onChange] = useState('free');

  return (
    <form data-testid="form">
      <RadioGroup aria-label="Plan" name="plan" onValueChange={onChange} value={value}>
        {PLANS.map((each) => (
          <Radio key={each} value={each}>
            {each}
          </Radio>
        ))}
      </RadioGroup>
    </form>
  );
};

describe('Radio in forms', () => {
  it('works with a Controller-style field on the group (value and onValueChange)', () => {
    render(<ControllerLikeForm />);
    expect(plan()).toBe('free');

    fireEvent.click(radio('team'));
    fireEvent.click(radio('pro'));

    expect(plan()).toBe('pro');
  });

  it('sends the value chosen, and nothing when there is none', () => {
    render(
      <form data-testid="form">
        <RadioGroup aria-label="Plan" name="plan">
          <Radio value="free">Free</Radio>
          <Radio value="pro">Pro</Radio>
        </RadioGroup>
      </form>,
    );
    expect(plan()).toBeNull();

    fireEvent.click(radio('Pro'));
    expect(plan()).toBe('pro');
  });

  it('goes back to defaultValue on form.reset()', () => {
    render(
      <form data-testid="form">
        <RadioGroup aria-label="Plan" defaultValue="free" name="plan">
          <Radio value="free">Free</Radio>
          <Radio value="pro">Pro</Radio>
        </RadioGroup>
      </form>,
    );

    fireEvent.click(radio('Pro'));
    getForm().reset();

    expect(plan()).toBe('free');
  });

  it('works with a register-style field on each radio (uncontrolled, ref and onChange)', () => {
    const form = createRegister();
    const { rerender } = render(<RegisteredForm form={form} />);

    form.setValue('team');
    rerender(<RegisteredForm form={form} />);
    expect(plan()).toBe('team');

    fireEvent.click(radio('free'));
    expect(form.getValue()).toBe('free');
    expect(plan()).toBe('free');
  });

  it('works with a Formik-style field on each radio (checked and onChange)', () => {
    render(<FormikLikeForm />);
    expect(plan()).toBe('free');

    fireEvent.click(radio('team'));
    fireEvent.click(radio('pro'));

    expect(plan()).toBe('pro');
    expect(radio('team').checked).toBe(false);
  });
});
