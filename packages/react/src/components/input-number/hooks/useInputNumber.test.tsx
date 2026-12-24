import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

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

const Steps = (props: UseInputNumberProps) => {
  const { inputProps, increment, decrement } = useInputNumber({ defaultValue: 1, ...props });

  return (
    <>
      <input aria-label="Quantity" {...inputProps} />
      <button
        onClick={() => {
          increment();
          increment();
        }}
        type="button"
      >
        Two up
      </button>
      <button
        onClick={() => {
          increment();
          decrement();
        }}
        type="button"
      >
        Up and down
      </button>
    </>
  );
};

describe('useInputNumber', () => {
  it('adds up several steps in one event', () => {
    const onValueChange = vi.fn();

    render(<Steps onValueChange={onValueChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Two up' }));

    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([2, 3]);
    expect(screen.getByRole<HTMLInputElement>('spinbutton').value).toBe('3');

    fireEvent.click(screen.getByRole('button', { name: 'Up and down' }));

    expect(screen.getByRole<HTMLInputElement>('spinbutton').value).toBe('3');
  });

  it('starts from the value of a parent that rejected the last step', async () => {
    const onValueChange = vi.fn();

    render(<Steps onValueChange={onValueChange} value={1} />);

    for (let press = 0; press < 2; press++) {
      await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Two up' })));
    }

    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([2, 3, 2, 3]);
  });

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
