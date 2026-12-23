import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useInputNumber } from './useInputNumber';
import type { UseInputNumberProps } from '../types/InputNumber.types';

const Rating = (props: UseInputNumberProps) => {
  const { inputProps, hiddenInputProps, increment, decrement, canIncrement, canDecrement, value } =
    useInputNumber({ min: 0, max: 5, ...props });

  return (
    <>
      <input aria-label="Rating" {...inputProps} />
      {hiddenInputProps && <input {...hiddenInputProps} />}
      <button disabled={!canDecrement} onClick={decrement} type="button">
        Less
      </button>
      <button disabled={!canIncrement} onClick={increment} type="button">
        More
      </button>
      <output data-testid="value">{String(value)}</output>
    </>
  );
};

describe('useInputNumber', () => {
  it('drives buttons of your own, outside an InputGroup', () => {
    render(<Rating defaultValue={4} />);

    fireEvent.click(screen.getByRole('button', { name: 'More' }));

    expect(screen.getByTestId('value').textContent).toBe('5');
    expect((screen.getByRole('button', { name: 'More' }) as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Less' }));

    expect(screen.getByTestId('value').textContent).toBe('4');
  });

  it('returns the props of the hidden input only with name', () => {
    const { container, unmount } = render(<Rating />);

    expect(container.querySelector('input[type="hidden"]')).toBeNull();
    unmount();

    const named = render(<Rating defaultValue={3} name="rating" />);
    const hidden = named.container.querySelector('input[type="hidden"]') as HTMLInputElement;

    expect(hidden.name).toBe('rating');
    expect(hidden.value).toBe('3');
  });

  it('returns the spinbutton props for any input', () => {
    render(<Rating defaultValue={2} />);

    const field = screen.getByRole('spinbutton');

    expect(field.getAttribute('aria-valuemax')).toBe('5');
    expect(field.hasAttribute('class')).toBe(false);
  });
});
