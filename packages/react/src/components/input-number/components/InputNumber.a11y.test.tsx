import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';

import { InputGroup } from '@/components/input/components/InputGroup';
import { InputGroupAddon } from '@/components/input/components/InputGroupAddon';

import { useInputNumber } from '../hooks/useInputNumber';
import { InputNumber } from './InputNumber';
import { InputNumberDecrement } from './InputNumberDecrement';
import { InputNumberIncrement } from './InputNumberIncrement';

const runAxe = async (container: HTMLElement) => {
  const { violations } = await axe.run(container, {
    // happy-dom does not compute layout or colors: those rules are covered in @jarl/theme.
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });

  return violations.map((each) => `${each.id}: ${each.help}`);
};

const HookField = () => {
  const { inputProps } = useInputNumber({ defaultValue: 3, max: 5, min: 0 });

  return <input aria-label="Rating" {...inputProps} />;
};

describe('InputNumber accessibility (WAI-ARIA APG Spinbutton pattern)', () => {
  it('has no axe violations in its supported states', async () => {
    const { container } = render(
      <>
        <label htmlFor="guests">Guests</label>
        <InputNumber defaultValue={2} id="guests" max={12} min={1} name="guests" />
        <InputNumber aria-label="Empty" />
        <InputNumber aria-label="Disabled" defaultValue={1} disabled />
        <InputNumber aria-label="Disabled but focusable" defaultValue={1} disabled focusable />
        <InputNumber aria-label="Read-only" defaultValue={1} readOnly />
        <InputNumber aria-describedby="qty-error" aria-label="Invalid" invalid />
        <p id="qty-error">Enter a quantity.</p>
        <InputNumber
          aria-label="Price"
          defaultValue={1234.5}
          format={{ style: 'currency', currency: 'EUR' }}
        />
        <label htmlFor="qty">Quantity</label>
        <InputGroup>
          <InputNumber defaultValue={1} id="qty" max={1} min={1} />
          <InputGroupAddon>
            <InputNumberDecrement aria-label="Decrease quantity" />
            <InputNumberIncrement aria-label="Increase quantity" />
          </InputGroupAddon>
        </InputGroup>
        <HookField />
      </>,
    );

    expect(await runAxe(container)).toEqual([]);
  });

  it('reports a field without an accessible name (the consumer must provide one)', async () => {
    const { container } = render(<InputNumber />);

    expect(await runAxe(container)).toContain('label: Form elements must have labels');
  });

  it('is a spinbutton with its value, limits and text', () => {
    render(
      <InputNumber
        aria-label="Price"
        defaultValue={5}
        format={{ style: 'currency', currency: 'USD' }}
        locale="en-US"
        max={10}
        min={0}
      />,
    );

    const field = screen.getByRole('spinbutton', { name: 'Price' });

    expect(field.getAttribute('aria-valuenow')).toBe('5');
    expect(field.getAttribute('aria-valuemin')).toBe('0');
    expect(field.getAttribute('aria-valuemax')).toBe('10');
    expect(field.getAttribute('aria-valuetext')).toBe('$5.00');
  });

  it('keeps the stepper buttons out of the tab order: the keyboard uses the arrow keys', () => {
    render(
      <InputGroup>
        <InputNumber aria-label="Quantity" />
        <InputGroupAddon>
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>,
    );

    expect(screen.getByRole('spinbutton').tabIndex).toBe(0);
    expect(screen.getByRole('button').tabIndex).toBe(-1);
  });
});
