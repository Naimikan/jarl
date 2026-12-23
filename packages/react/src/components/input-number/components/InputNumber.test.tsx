import { fireEvent, render, screen } from '@testing-library/react';
import { createRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { InputNumber } from './InputNumber';

const getField = () => screen.getByRole('spinbutton') as HTMLInputElement;

const type = (text: string) => fireEvent.change(getField(), { target: { value: text } });

const Controlled = ({ onValueChange }: { onValueChange?: (value: number | null) => void }) => {
  const [value, setValue] = useState<number | null>(5);

  return (
    <>
      <InputNumber
        aria-label="Quantity"
        onValueChange={(next) => {
          setValue(next);
          onValueChange?.(next);
        }}
        value={value}
      />
      <output data-testid="value">{String(value)}</output>
    </>
  );
};

describe('InputNumber', () => {
  it('renders a text input with the spinbutton role and the base classes', () => {
    render(<InputNumber aria-label="Quantity" className="custom" />);

    const field = getField();

    expect(field.type).toBe('text');
    expect(field.className).toBe('jarl-input jarl-input-number custom');
    expect(field.getAttribute('autocomplete')).toBe('off');
    expect(field.getAttribute('spellcheck')).toBe('false');
  });

  it('puts the id and the ref on the visible input', () => {
    const ref = createRef<HTMLInputElement>();

    render(
      <>
        <label htmlFor="qty">Quantity</label>
        <InputNumber id="qty" ref={ref} />
      </>,
    );

    expect(screen.getByLabelText('Quantity')).toBe(getField());
    expect(ref.current).toBe(getField());
  });

  it('exposes the value and the limits with ARIA', () => {
    render(<InputNumber aria-label="Quantity" defaultValue={3} max={10} min={1} />);

    const field = getField();

    expect(field.value).toBe('3');
    expect(field.getAttribute('aria-valuenow')).toBe('3');
    expect(field.getAttribute('aria-valuemin')).toBe('1');
    expect(field.getAttribute('aria-valuemax')).toBe('10');
  });

  it('leaves out the limits it does not have, and the value when empty', () => {
    render(<InputNumber aria-label="Quantity" />);

    const field = getField();

    expect(field.value).toBe('');
    expect(field.hasAttribute('aria-valuenow')).toBe(false);
    expect(field.hasAttribute('aria-valuemin')).toBe(false);
    expect(field.hasAttribute('aria-valuemax')).toBe(false);
  });

  it('picks the virtual keyboard from the precision', () => {
    const { rerender } = render(<InputNumber aria-label="Quantity" />);

    expect(getField().inputMode).toBe('numeric');

    rerender(<InputNumber aria-label="Quantity" step={0.5} />);
    expect(getField().inputMode).toBe('decimal');

    rerender(<InputNumber aria-label="Quantity" format={{ style: 'currency', currency: 'EUR' }} />);
    expect(getField().inputMode).toBe('decimal');

    rerender(<InputNumber aria-label="Quantity" inputMode="text" />);
    expect(getField().inputMode).toBe('text');
  });

  describe('typing', () => {
    it('reports the number, and null while it is not a number yet', () => {
      const onValueChange = vi.fn();

      render(<InputNumber aria-label="Quantity" onValueChange={onValueChange} />);

      type('-');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(getField().value).toBe('-');

      type('-1.5');
      expect(onValueChange).toHaveBeenLastCalledWith(
        -1.5,
        expect.objectContaining({ reason: 'input' }),
      );
    });

    it('drops what a number cannot hold, and reads a comma as the decimal separator', () => {
      const onValueChange = vi.fn();

      render(<InputNumber aria-label="Quantity" onValueChange={onValueChange} />);

      type('1a2,5');

      expect(getField().value).toBe('12,5');
      expect(onValueChange).toHaveBeenLastCalledWith(12.5, expect.anything());
    });

    it('reads a pasted number with thousands separators', () => {
      const onValueChange = vi.fn();

      render(<InputNumber aria-label="Quantity" onValueChange={onValueChange} />);

      type('1,234.5');

      expect(onValueChange).toHaveBeenLastCalledWith(1234.5, expect.anything());
    });

    it('calls the native onChange with the event first', () => {
      const calls: string[] = [];

      render(
        <InputNumber
          aria-label="Quantity"
          onChange={() => calls.push('onChange')}
          onValueChange={() => calls.push('onValueChange')}
        />,
      );

      type('4');

      expect(calls).toEqual(['onChange', 'onValueChange']);
    });

    it('brings the value within min and max when the field loses focus', () => {
      const onValueChange = vi.fn();

      render(<InputNumber aria-label="Quantity" max={10} min={1} onValueChange={onValueChange} />);

      fireEvent.focus(getField());
      type('50');
      fireEvent.blur(getField());

      expect(onValueChange).toHaveBeenLastCalledWith(
        10,
        expect.objectContaining({ reason: 'blur' }),
      );
      expect(getField().value).toBe('10');
    });

    it('empties the value when the text is not a number on blur', () => {
      const onValueChange = vi.fn();

      render(<InputNumber aria-label="Quantity" defaultValue={2} onValueChange={onValueChange} />);

      fireEvent.focus(getField());
      type('-');
      fireEvent.blur(getField());

      expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
      expect(getField().value).toBe('');
    });
  });

  describe('keyboard', () => {
    const press = (key: string) => fireEvent.keyDown(getField(), { key });

    it('steps with the arrows, Page Up and Page Down, and jumps with Home and End', () => {
      render(<InputNumber aria-label="Quantity" defaultValue={50} max={100} min={0} step={2} />);

      press('ArrowUp');
      expect(getField().value).toBe('52');

      press('ArrowDown');
      press('ArrowDown');
      expect(getField().value).toBe('48');

      press('PageUp');
      expect(getField().value).toBe('68');

      press('PageDown');
      expect(getField().value).toBe('48');

      press('End');
      expect(getField().value).toBe('100');

      press('Home');
      expect(getField().value).toBe('0');
    });

    it('stops at the limits', () => {
      render(<InputNumber aria-label="Quantity" defaultValue={9} max={10} />);

      press('PageUp');

      expect(getField().value).toBe('10');
    });

    it('starts from 0, within the limits, when empty', () => {
      const { unmount } = render(<InputNumber aria-label="Quantity" />);

      press('ArrowUp');
      expect(getField().value).toBe('0');
      unmount();

      render(<InputNumber aria-label="Quantity" min={5} />);
      press('ArrowDown');
      expect(getField().value).toBe('5');
    });

    it('lets Home and End move the caret when there is no limit', () => {
      render(<InputNumber aria-label="Quantity" defaultValue={3} />);

      expect(fireEvent.keyDown(getField(), { key: 'Home' })).toBe(true);
      expect(getField().value).toBe('3');
    });

    it('keeps the precision of the step and avoids floating point noise', () => {
      render(<InputNumber aria-label="Price" defaultValue={0.1} step={0.2} />);

      press('ArrowUp');

      expect(getField().value).toBe('0.3');
    });

    it("runs the consumer's onKeyDown first, and lets it cancel the step", () => {
      render(
        <InputNumber
          aria-label="Quantity"
          defaultValue={1}
          onKeyDown={(event) => {
            if (event.key === 'ArrowUp') {
              event.preventDefault();
            }
          }}
        />,
      );

      press('ArrowUp');
      expect(getField().value).toBe('1');

      press('ArrowDown');
      expect(getField().value).toBe('0');
    });

    it('reports keyboard changes with their reason and event', () => {
      const onValueChange = vi.fn();

      render(<InputNumber aria-label="Quantity" defaultValue={1} onValueChange={onValueChange} />);

      press('ArrowUp');

      expect(onValueChange).toHaveBeenCalledWith(
        2,
        expect.objectContaining({ reason: 'keyboard', event: expect.any(KeyboardEvent) }),
      );
    });

    it('does nothing while disabled, read-only or disabled and focusable', () => {
      const onValueChange = vi.fn();
      const { rerender } = render(
        <InputNumber
          aria-label="Quantity"
          defaultValue={1}
          onValueChange={onValueChange}
          readOnly
        />,
      );

      press('ArrowUp');

      rerender(
        <InputNumber
          aria-label="Quantity"
          defaultValue={1}
          disabled
          focusable
          onValueChange={onValueChange}
        />,
      );
      press('ArrowUp');

      expect(onValueChange).not.toHaveBeenCalled();
      expect(getField().value).toBe('1');
    });
  });

  describe('format', () => {
    const euros = { style: 'currency', currency: 'EUR' } as const;

    it('shows the formatted value without focus and the plain number while editing', () => {
      render(
        <InputNumber aria-label="Price" defaultValue={1234.5} format={euros} locale="en-US" />,
      );

      expect(getField().value).toBe('€1,234.50');
      expect(getField().getAttribute('aria-valuetext')).toBe('€1,234.50');
      expect(getField().getAttribute('aria-valuenow')).toBe('1234.5');

      fireEvent.focus(getField());
      expect(getField().value).toBe('1234.5');

      fireEvent.blur(getField());
      expect(getField().value).toBe('€1,234.50');
    });

    it('shows the precision of the step without a format', () => {
      render(<InputNumber aria-label="Price" defaultValue={1.5} step={0.01} />);

      expect(getField().value).toBe('1.50');
      expect(getField().hasAttribute('aria-valuetext')).toBe(false);
    });
  });

  it('shows the controlled value when the parent rejects a step', () => {
    render(<InputNumber aria-label="Quantity" onValueChange={() => {}} value={5} />);

    fireEvent.focus(getField());
    fireEvent.keyDown(getField(), { key: 'ArrowUp' });

    expect(getField().value).toBe('5');
    expect(getField().getAttribute('aria-valuenow')).toBe('5');
  });

  it("keeps the consumer's aria-valuetext", () => {
    render(<InputNumber aria-label="Weight" aria-valuetext="1 kilogram" defaultValue={1} />);

    expect(getField().getAttribute('aria-valuetext')).toBe('1 kilogram');
  });

  it('steps by a largeStep finer than step', () => {
    render(<InputNumber aria-label="Quantity" defaultValue={1} largeStep={0.25} />);

    fireEvent.keyDown(getField(), { key: 'PageUp' });

    expect(getField().value).toBe('1.25');
  });

  it('keeps very large numbers on focus and blur', () => {
    render(<InputNumber aria-label="Quantity" defaultValue={1e21} />);

    fireEvent.focus(getField());
    fireEvent.blur(getField());

    expect(getField().getAttribute('aria-valuenow')).toBe('1e+21');
  });

  it('follows value when controlled', () => {
    const onValueChange = vi.fn();

    render(<Controlled onValueChange={onValueChange} />);

    fireEvent.keyDown(getField(), { key: 'ArrowUp' });

    expect(screen.getByTestId('value').textContent).toBe('6');
    expect(getField().value).toBe('6');
  });

  it('changes with the wheel only with enableWheelChange and while focused', () => {
    const { rerender } = render(<InputNumber aria-label="Quantity" defaultValue={1} />);

    getField().focus();
    fireEvent.wheel(getField(), { deltaY: -100 });
    expect(getField().value).toBe('1');

    rerender(<InputNumber aria-label="Quantity" defaultValue={1} enableWheelChange />);

    fireEvent.wheel(getField(), { deltaY: -100 });
    expect(getField().value).toBe('2');

    getField().blur();
    fireEvent.wheel(getField(), { deltaY: 100 });
    expect(getField().value).toBe('2');
  });

  it('sets the disabled, read-only and invalid states like Input', () => {
    const { rerender } = render(<InputNumber aria-label="Quantity" disabled />);

    expect(getField().disabled).toBe(true);
    expect(getField().hasAttribute('data-disabled')).toBe(true);

    rerender(<InputNumber aria-label="Quantity" disabled focusable invalid />);

    expect(getField().disabled).toBe(false);
    expect(getField().readOnly).toBe(true);
    expect(getField().getAttribute('aria-disabled')).toBe('true');
    expect(getField().getAttribute('aria-invalid')).toBe('true');
    expect(getField().hasAttribute('data-invalid')).toBe(true);
  });
});
