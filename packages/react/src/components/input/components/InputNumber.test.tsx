import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { InputNumber } from './InputNumber';

const getField = () => screen.getByRole('spinbutton') as HTMLInputElement;

describe('InputNumber on the Input base', () => {
  it('renders the field inside an InputGroup, with the id on the input', () => {
    render(
      <>
        <label htmlFor="qty">Quantity</label>
        <InputNumber defaultValue={2} id="qty" />
      </>,
    );

    const field = getField();

    expect(screen.getByLabelText('Quantity')).toBe(field);
    expect(field.className).toBe('jarl-input');
    expect(field.parentElement?.className).toBe('jarl-input-group jarl-input-number');
    expect(field.value).toBe('2');
  });

  it('steps with the arrow keys and the stepper buttons', () => {
    const onChange = vi.fn();

    render(<InputNumber aria-label="Quantity" defaultValue={2} max={3} onChange={onChange} />);

    fireEvent.keyDown(getField(), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith({ name: undefined, value: 3 });

    fireEvent.click(screen.getByRole('button', { name: 'Decrease' }), { detail: 0 });
    expect(onChange).toHaveBeenLastCalledWith({ name: undefined, value: 2 });
  });

  it('passes invalid, disabled and focusable to the field', () => {
    render(<InputNumber aria-label="Quantity" disabled focusable invalid />);

    const field = getField();

    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-disabled')).toBe('true');
    expect(field.readOnly).toBe(true);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
