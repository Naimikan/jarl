import { fireEvent, render, screen } from '@testing-library/react';
import { type ChangeEvent, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { NativeSelect } from './NativeSelect';

const getForm = () => screen.getByTestId('form') as HTMLFormElement;
const getSelect = () => screen.getByRole('combobox', { name: 'Plan' }) as HTMLSelectElement;

const plans = (
  <>
    <option value="">Choose a plan</option>
    <option value="free">Free</option>
    <option value="pro">Pro</option>
  </>
);

/** A library that gives a value and an `onChange(value)`. */
const ControllerLike = () => {
  const [value, setValue] = useState('');

  return (
    <>
      <NativeSelect aria-label="Plan" name="plan" onValueChange={setValue} value={value}>
        {plans}
      </NativeSelect>
      <output data-testid="value">{value}</output>
    </>
  );
};

describe('NativeSelect in forms', () => {
  // happy-dom sends a disabled one and only one value of a `multiple`: those are in the browser tests.
  it('sends its value, also when it is disabled but focusable', () => {
    render(
      <form data-testid="form">
        <NativeSelect aria-label="Plan" defaultValue="pro" name="plan">
          {plans}
        </NativeSelect>
        <NativeSelect aria-label="Locked" defaultValue="free" disabled focusable name="locked">
          {plans}
        </NativeSelect>
      </form>,
    );

    const data = new FormData(getForm());

    expect(data.get('plan')).toBe('pro');
    expect(data.get('locked')).toBe('free');
  });

  it('takes part in constraint validation with required', () => {
    render(
      <form data-testid="form">
        <NativeSelect aria-label="Plan" name="plan" required>
          {plans}
        </NativeSelect>
      </form>,
    );

    expect(getForm().checkValidity()).toBe(false);

    fireEvent.change(getSelect(), { target: { value: 'pro' } });

    expect(getForm().checkValidity()).toBe(true);
  });

  it('works with a register-style field: ref, native events and a value written from outside', () => {
    const ref = vi.fn();
    const onBlur = vi.fn();
    const names: string[] = [];

    render(
      <NativeSelect
        aria-label="Plan"
        name="plan"
        onBlur={onBlur}
        onChange={(event: ChangeEvent<HTMLSelectElement>) => names.push(event.target.name)}
        ref={ref}
      >
        {plans}
      </NativeSelect>,
    );

    fireEvent.change(getSelect(), { target: { value: 'free' } });
    fireEvent.blur(getSelect());

    const [element] = ref.mock.calls[0] as [HTMLSelectElement];

    element.value = 'pro';

    expect(names).toEqual(['plan']);
    expect(onBlur).toHaveBeenCalledWith(expect.objectContaining({ type: 'blur' }));
    expect(getSelect().value).toBe('pro');
  });

  it('works with a Controller-style field (value and onChange(value))', () => {
    render(<ControllerLike />);

    fireEvent.change(getSelect(), { target: { value: 'free' } });

    expect(getSelect().value).toBe('free');
    expect(screen.getByTestId('value').textContent).toBe('free');
  });
});
