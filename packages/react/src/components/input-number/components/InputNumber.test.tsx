import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef, type ReactElement, useState } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { InputGroup } from '@/components/input';

import { InputNumber } from './InputNumber';
import { InputNumberDecrement } from './InputNumberDecrement';
import type { InputNumberProps } from '../types/InputNumber.types';

const getField = () => screen.getByRole('spinbutton') as HTMLInputElement;

const type = (text: string) => fireEvent.change(getField(), { target: { value: text } });

// The parent takes a number only when `accept` says so, and can set one of its own.
const Picky = ({ accept }: { accept: (value: number | null) => boolean }) => {
  const [value, setValue] = useState<number | null>(5);

  return (
    <>
      <InputNumber
        aria-label="Quantity"
        locale="ja-JP"
        max={12}
        onValueChange={(next) => accept(next) && setValue(next)}
        value={value}
      />
      <button onClick={() => setValue(10)} type="button">
        Set 10
      </button>
    </>
  );
};

const Controlled = ({ onValueChange }: { onValueChange?: (value: number | null) => void }) => {
  const [value, setValue] = useState<number | null>(5);

  return (
    <>
      <InputNumber
        aria-label="Quantity"
        locale="en-US"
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

// Says when a number was brought within the limits.
const Corrected = () => {
  const [value, setValue] = useState<number | null>(2);
  const [message, setMessage] = useState('');

  return (
    <>
      <InputNumber
        aria-label="Quantity"
        locale="en-US"
        max={12}
        onValueChange={(next, { reason }) => {
          setMessage(reason === 'blur' ? `${value} corrected to ${next}` : '');
          setValue(next);
        }}
        value={value}
      />
      <output>{message}</output>
    </>
  );
};

const Wheel = (props: InputNumberProps) => (
  <InputNumber aria-label="Quantity" defaultValue={5} enableWheelChange locale="en-US" {...props} />
);

// Spread, because the linter takes a literal `aria-invalid={undefined}` for a mistake.
const undefinedAriaInvalid = { 'aria-invalid': undefined };

describe('InputNumber', () => {
  it('renders a text input with the spinbutton role and the base classes', () => {
    render(<InputNumber aria-label="Quantity" className="custom" locale="en-US" />);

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
        <InputNumber id="qty" locale="en-US" ref={ref} />
      </>,
    );

    expect(screen.getByLabelText('Quantity')).toBe(getField());
    expect(ref.current).toBe(getField());
  });

  it('exposes the value and the limits with ARIA', () => {
    render(<InputNumber aria-label="Quantity" defaultValue={3} locale="en-US" max={10} min={1} />);

    const field = getField();

    expect(field.value).toBe('3');
    expect(field.getAttribute('aria-valuenow')).toBe('3');
    expect(field.getAttribute('aria-valuemin')).toBe('1');
    expect(field.getAttribute('aria-valuemax')).toBe('10');
  });

  it('leaves out the limits it does not have, and the value when empty', () => {
    render(<InputNumber aria-label="Quantity" locale="en-US" />);

    const field = getField();

    expect(field.value).toBe('');
    expect(field.hasAttribute('aria-valuenow')).toBe(false);
    expect(field.hasAttribute('aria-valuemin')).toBe(false);
    expect(field.hasAttribute('aria-valuemax')).toBe(false);
  });

  it('picks the virtual keyboard from the precision', () => {
    const { rerender } = render(<InputNumber aria-label="Quantity" locale="en-US" />);

    expect(getField().inputMode).toBe('numeric');

    rerender(<InputNumber aria-label="Quantity" locale="en-US" step={0.5} />);
    expect(getField().inputMode).toBe('decimal');

    rerender(
      <InputNumber
        aria-label="Quantity"
        format={{ style: 'currency', currency: 'EUR' }}
        locale="en-US"
      />,
    );
    expect(getField().inputMode).toBe('decimal');

    rerender(<InputNumber aria-label="Quantity" inputMode="text" locale="en-US" />);
    expect(getField().inputMode).toBe('text');
  });

  it('takes its own autoComplete, inputMode and spellCheck when they are undefined', () => {
    render(
      <InputNumber
        aria-label="Quantity"
        autoComplete={undefined}
        inputMode={undefined}
        locale="en-US"
        spellCheck={undefined}
      />,
    );

    expect(getField().getAttribute('autocomplete')).toBe('off');
    expect(getField().getAttribute('inputmode')).toBe('numeric');
    expect(getField().getAttribute('spellcheck')).toBe('false');
  });

  it('keeps the autoComplete, inputMode and spellCheck it is given over its own', () => {
    render(
      <InputNumber
        aria-label="Quantity"
        autoComplete="postal-code"
        inputMode="text"
        locale="en-US"
        spellCheck
      />,
    );

    expect(getField().getAttribute('autocomplete')).toBe('postal-code');
    expect(getField().getAttribute('inputmode')).toBe('text');
    expect(getField().getAttribute('spellcheck')).toBe('true');
  });

  describe('typing', () => {
    it('keeps the caret in place when it drops a character', () => {
      render(<InputNumber aria-label="Quantity" defaultValue={34} locale="en-US" />);

      const field = getField();

      act(() => field.focus());
      fireEvent.input(field, { target: { value: '3x4', selectionStart: 2, selectionEnd: 2 } });

      expect(field.value).toBe('34');
      expect(field.selectionStart).toBe(1);
      expect(field.selectionEnd).toBe(1);
    });

    it('reports the number, and null while it is not a number yet', () => {
      const onValueChange = vi.fn();

      render(<InputNumber aria-label="Quantity" locale="en-US" onValueChange={onValueChange} />);

      type('-');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(getField().value).toBe('-');

      type('-1.5');
      expect(onValueChange).toHaveBeenLastCalledWith(
        -1.5,
        expect.objectContaining({ reason: 'input' }),
      );
    });

    it('drops what a number cannot hold, and reads the decimal separator of the locale', () => {
      const onValueChange = vi.fn();

      render(<InputNumber aria-label="Quantity" locale="en-US" onValueChange={onValueChange} />);

      type('a12.5b');

      expect(getField().value).toBe('12.5');
      expect(onValueChange).toHaveBeenLastCalledWith(12.5, expect.anything());
    });

    it('leaves the value as it was when the text has more than one number', () => {
      const onValueChange = vi.fn();

      render(
        <InputNumber
          aria-label="Quantity"
          defaultValue={7}
          locale="en-US"
          onValueChange={onValueChange}
        />,
      );

      fireEvent.focus(getField());

      for (const text of ['1e5', '1.5e-3', '10-20']) {
        type(text);

        expect(getField().value).toBe('7');
      }

      fireEvent.blur(getField());

      expect(getField().value).toBe('7');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it('leaves the text of an input method alone until it is confirmed', () => {
      const onCompositionEnd = vi.fn();
      const onValueChange = vi.fn();

      render(
        <InputNumber
          aria-label="Quantity"
          locale="ja-JP"
          onCompositionEnd={onCompositionEnd}
          onValueChange={onValueChange}
        />,
      );

      const field = getField();
      const compose = (value: string) =>
        fireEvent.input(field, { isComposing: true, target: { value } });

      compose('１');
      compose('１２');
      expect(field.value).toBe('１２');

      fireEvent.compositionEnd(field);
      expect(field.value).toBe('12');
      expect(onCompositionEnd).toHaveBeenCalledTimes(1);
      expect(onValueChange).toHaveBeenLastCalledWith(12, expect.anything());

      compose('12か3');
      expect(field.value).toBe('12か3');
      expect(field.getAttribute('aria-valuenow')).toBe('12');
      fireEvent.compositionEnd(field);
      expect(field.value).toBe('12');
      expect(onValueChange).not.toHaveBeenCalledWith(123, expect.anything());
    });

    it('leaves the text of an input method alone when the parent rejects the number', () => {
      render(<Picky accept={() => false} />);

      const field = getField();

      fireEvent.input(field, { isComposing: true, target: { value: '１' } });
      expect(field.value).toBe('１');

      fireEvent.compositionEnd(field);
      expect(field.value).toBe('5');
    });

    it('does not take the Enter that confirms an input method', () => {
      render(<InputNumber aria-label="Quantity" locale="ja-JP" max={12} />);

      type('99');
      // Safari ends the composition before the key, and only `keyCode` tells it apart.
      fireEvent.keyDown(getField(), { key: 'Enter', keyCode: 229 });

      expect(getField().value).toBe('99');
    });

    it.each([
      ['Enter', () => fireEvent.keyDown(getField(), { key: 'Enter' })],
      ['blur', () => fireEvent.blur(getField())],
    ])('does not bring back a text the field no longer shows, on %s', (_, finish) => {
      render(<Picky accept={(next) => next !== null && next <= 50} />);

      fireEvent.focus(getField());
      type('99');
      expect(getField().value).toBe('5');
      finish();
      expect(getField().value).toBe('5');

      fireEvent.focus(getField());
      type('7');
      fireEvent.click(screen.getByText('Set 10'));
      finish();
      expect(getField().value).toBe('10');
    });

    it('brings the value within the limits on Enter, before the form is submitted', () => {
      const onValueChange = vi.fn();

      render(
        <InputNumber
          aria-label="Quantity"
          locale="en-US"
          max={12}
          onValueChange={onValueChange}
          required
        />,
      );

      fireEvent.focus(getField());
      type('99');
      expect(fireEvent.keyDown(getField(), { key: 'Enter' })).toBe(true);

      expect(getField().value).toBe('12');
      expect(onValueChange).toHaveBeenLastCalledWith(
        12,
        expect.objectContaining({ reason: 'keyboard' }),
      );

      type('-');
      fireEvent.keyDown(getField(), { key: 'Enter' });

      expect(getField().validity.patternMismatch).toBe(true);
    });

    it('reads a pasted number with thousands separators', () => {
      const onValueChange = vi.fn();

      render(<InputNumber aria-label="Quantity" locale="en-US" onValueChange={onValueChange} />);

      type('1,234.5');

      expect(onValueChange).toHaveBeenLastCalledWith(1234.5, expect.anything());
    });

    it('calls the native onChange with the event first', () => {
      const calls: string[] = [];

      render(
        <InputNumber
          aria-label="Quantity"
          locale="en-US"
          onChange={() => calls.push('onChange')}
          onValueChange={() => calls.push('onValueChange')}
        />,
      );

      type('4');

      expect(calls).toEqual(['onChange', 'onValueChange']);
    });

    it('brings the value within min and max when the field loses focus', () => {
      const onValueChange = vi.fn();

      render(
        <InputNumber
          aria-label="Quantity"
          locale="en-US"
          max={10}
          min={1}
          onValueChange={onValueChange}
        />,
      );

      fireEvent.focus(getField());
      type('50');
      fireEvent.blur(getField());

      expect(onValueChange).toHaveBeenLastCalledWith(
        10,
        expect.objectContaining({ reason: 'blur' }),
      );
      expect(getField().value).toBe('10');
    });

    describe('with keepOutOfRange', () => {
      it.each([
        ['blur', () => fireEvent.blur(getField())],
        ['Enter', () => fireEvent.keyDown(getField(), { key: 'Enter' })],
      ])('keeps a number out of min and max on %s, as invalid', (_, finish) => {
        const onValueChange = vi.fn();

        render(
          <InputNumber
            aria-label="Quantity"
            keepOutOfRange
            locale="en-US"
            max={12}
            min={2}
            onValueChange={onValueChange}
          />,
        );

        for (const text of ['500', '1']) {
          fireEvent.focus(getField());
          type(text);
          finish();

          expect(getField().value).toBe(text);
          expect(getField().getAttribute('aria-invalid')).toBe('true');
          expect(getField().hasAttribute('data-invalid')).toBe(true);
          expect(onValueChange).toHaveBeenLastCalledWith(
            Number(text),
            expect.objectContaining({ reason: 'input' }),
          );
        }

        type('5');
        finish();
        expect(getField().getAttribute('aria-invalid')).toBeNull();
      });

      it('still brings it within the limits with a step', () => {
        const onValueChange = vi.fn();

        render(
          <InputNumber
            aria-label="Quantity"
            keepOutOfRange
            locale="en-US"
            max={12}
            min={2}
            onValueChange={onValueChange}
          />,
        );

        for (const [text, key, value] of [
          ['500', 'ArrowDown', 12],
          ['500', 'ArrowUp', 12],
          ['-5', 'ArrowUp', 2],
        ] as const) {
          fireEvent.focus(getField());
          type(text);
          fireEvent.blur(getField());
          fireEvent.keyDown(getField(), { key });

          expect(getField().value).toBe(String(value));
          expect(getField().getAttribute('aria-invalid')).toBeNull();
          expect(onValueChange).toHaveBeenLastCalledWith(
            value,
            expect.objectContaining({ reason: 'keyboard' }),
          );
        }
      });

      it.each(['decrement', 'wheel'])('still brings it within the limits with the %s', (reason) => {
        const onValueChange = vi.fn();

        render(
          <InputGroup>
            <InputNumber
              aria-label="Quantity"
              enableWheelChange
              keepOutOfRange
              locale="en-US"
              max={12}
              onValueChange={onValueChange}
            />
            <InputNumberDecrement />
          </InputGroup>,
        );

        act(() => getField().focus());
        type('500');

        if (reason === 'wheel') {
          fireEvent.wheel(getField(), { deltaY: 100 });
        } else {
          fireEvent.blur(getField());
          fireEvent.click(screen.getByRole('button', { name: 'Decrease' }));
        }

        expect(getField().value).toBe('12');
        expect(onValueChange).toHaveBeenLastCalledWith(12, expect.objectContaining({ reason }));
      });

      it('does not let the rounding take a valid number out of the limits', () => {
        const format = { currency: 'EUR', roundingIncrement: 5, style: 'currency' } as const;

        render(
          <InputNumber
            aria-label="Price"
            format={{ ...format, maximumFractionDigits: 2, minimumFractionDigits: 2 }}
            keepOutOfRange
            locale="en-US"
            max={9.99}
            name="price"
            step={0.01}
          />,
        );

        fireEvent.focus(getField());
        type('9.99');
        fireEvent.blur(getField());

        expect(document.querySelector<HTMLInputElement>('[name="price"]')?.value).toBe('9.99');
        expect(getField().getAttribute('aria-invalid')).toBeNull();
      });

      it('keeps a percentage, and your pattern while the number is within the limits', () => {
        render(
          <InputNumber
            aria-label="Discount"
            format={{ style: 'percent' }}
            keepOutOfRange
            locale="en-US"
            max={1}
            pattern=".*"
          />,
        );
        const enter = (text: string) => {
          fireEvent.focus(getField());
          type(text);
          fireEvent.blur(getField());
        };

        enter('250');
        expect(getField().value).toBe('250%');
        expect(getField().getAttribute('aria-invalid')).toBe('true');
        expect(getField().pattern).not.toBe('.*');

        enter('25');
        expect(getField().value).toBe('25%');
        expect(getField().pattern).toBe('.*');
      });

      it('still rounds it to the format', () => {
        render(
          <InputNumber
            aria-label="Price"
            format={{ style: 'currency', currency: 'EUR' }}
            keepOutOfRange
            locale="en-US"
            max={1000}
            step={0.01}
          />,
        );

        fireEvent.focus(getField());
        type('5000.239');
        fireEvent.blur(getField());

        expect(getField().value).toBe('€5,000.24');
        expect(getField().getAttribute('aria-invalid')).toBe('true');
      });
    });

    it('keeps a text that is not a number on blur, and marks it as invalid', () => {
      const onValueChange = vi.fn();

      render(
        <InputNumber
          aria-label="Quantity"
          defaultValue={2}
          locale="en-US"
          onValueChange={onValueChange}
        />,
      );

      fireEvent.focus(getField());
      type('1.2.3');
      expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
      // Not while typing: `-` is on its way to `-5`. Without the attribute, Chromium would expose the
      // field as invalid, from its `pattern`.
      expect(getField().getAttribute('aria-invalid')).toBe('false');
      expect(getField().hasAttribute('data-invalid')).toBe(false);

      fireEvent.blur(getField());
      expect(getField().value).toBe('1.2.3');
      expect(getField().getAttribute('aria-invalid')).toBe('true');
      expect(getField().hasAttribute('data-invalid')).toBe(true);

      fireEvent.focus(getField());
      expect(getField().value).toBe('1.2.3');
      expect(getField().getAttribute('aria-invalid')).toBe('true');

      type('1.2');
      fireEvent.blur(getField());
      expect(getField().value).toBe('1.2');
      expect(getField().getAttribute('aria-invalid')).toBeNull();
    });

    it('keeps a text that is not a number on Enter', () => {
      render(<InputNumber aria-label="Quantity" locale="en-US" />);

      fireEvent.focus(getField());
      type('-');
      fireEvent.keyDown(getField(), { key: 'Enter' });

      expect(getField().value).toBe('-');
      expect(getField().getAttribute('aria-invalid')).toBe('true');
    });

    it('keeps your invalid while the text is not a number yet', () => {
      render(<InputNumber aria-label="Quantity" invalid locale="en-US" />);

      type('-');

      expect(getField().getAttribute('aria-invalid')).toBe('true');
    });

    it('is announced as invalid with aria-invalid={undefined}, once the field loses focus', () => {
      render(<InputNumber {...undefinedAriaInvalid} aria-label="Quantity" locale="en-US" />);

      fireEvent.focus(getField());
      type('1.2.3');
      expect(getField().getAttribute('aria-invalid')).toBe('false');

      fireEvent.blur(getField());
      expect(getField().getAttribute('aria-invalid')).toBe('true');
    });

    it('empties a text with only a space, in a locale that groups with it', () => {
      render(<InputNumber aria-label="Quantity" locale="fr-FR" />);

      fireEvent.focus(getField());
      type(' ');
      expect(getField().validity.valid).toBe(true);

      fireEvent.blur(getField());
      expect(getField().value).toBe('');
      expect(getField().getAttribute('aria-invalid')).toBeNull();
    });

    it('drops the text of an input method that a number cannot hold, when the field loses focus', () => {
      render(<InputNumber aria-label="Quantity" locale="ja-JP" />);

      fireEvent.focus(getField());
      fireEvent.compositionStart(getField());
      fireEvent.input(getField(), { target: { value: 'あ' }, isComposing: true });
      fireEvent.blur(getField());

      expect(getField().value).toBe('');
    });

    it('keeps a text that is not a number when onValueChange moves the focus', () => {
      render(
        <InputNumber
          aria-label="Quantity"
          defaultValue={2}
          locale="en-US"
          onValueChange={() => getField().blur()}
        />,
      );

      act(() => getField().focus());
      type('1.2.3');

      expect(getField().value).toBe('1.2.3');
      expect(getField().getAttribute('aria-invalid')).toBe('true');
    });

    it('drops a text that is not a number for a step or a value from outside', () => {
      const field = (value: number | null) => (
        <InputNumber aria-label="Quantity" locale="en-US" value={value} />
      );
      const { rerender } = render(field(null));
      const typeInvalid = () => {
        fireEvent.focus(getField());
        type('1.2.3');
        fireEvent.blur(getField());
        expect(getField().value).toBe('1.2.3');
      };

      typeInvalid();
      rerender(field(7));
      expect(getField().value).toBe('7');
      expect(getField().getAttribute('aria-invalid')).toBeNull();

      // It does not come back when the value is emptied later.
      rerender(field(null));
      expect(getField().value).toBe('');

      // Nor after Enter, with the focus still in the field.
      fireEvent.focus(getField());
      type('-');
      fireEvent.keyDown(getField(), { key: 'Enter' });
      rerender(field(7));
      rerender(field(null));
      expect(getField().value).toBe('');
      fireEvent.blur(getField());

      typeInvalid();
      fireEvent.keyDown(getField(), { key: 'ArrowUp' });
      expect(getField().value).toBe('');
    });
  });

  describe('keyboard', () => {
    const press = (key: string) => fireEvent.keyDown(getField(), { key });

    it('steps with the arrows, Page Up and Page Down, and jumps with Home and End', () => {
      render(
        <InputNumber
          aria-label="Quantity"
          defaultValue={50}
          locale="en-US"
          max={100}
          min={0}
          step={2}
        />,
      );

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
      render(<InputNumber aria-label="Quantity" defaultValue={9} locale="en-US" max={10} />);

      press('PageUp');

      expect(getField().value).toBe('10');
    });

    it('starts from 0, within the limits, when empty', () => {
      const { unmount } = render(<InputNumber aria-label="Quantity" locale="en-US" />);

      press('ArrowUp');
      expect(getField().value).toBe('0');
      unmount();

      render(<InputNumber aria-label="Quantity" locale="en-US" min={5} />);
      press('ArrowDown');
      expect(getField().value).toBe('5');
    });

    it('lets Home and End move the caret when there is no limit', () => {
      render(<InputNumber aria-label="Quantity" defaultValue={3} locale="en-US" />);

      expect(fireEvent.keyDown(getField(), { key: 'Home' })).toBe(true);
      expect(getField().value).toBe('3');
    });

    it('keeps the precision of the step and avoids floating point noise', () => {
      render(<InputNumber aria-label="Price" defaultValue={0.2} locale="en-US" step={0.1} />);

      press('ArrowUp');

      expect(getField().value).toBe('0.3');
    });

    it.each([
      [1234567.89, undefined, '1234567.90', '1234567.88'],
      [9175007.45, undefined, '9175007.46', '9175007.44'],
      [1234567.89, 1234560, '1234567.90', '1234567.88'],
      [123456789012.34, undefined, '123456789012.35', '123456789012.33'],
    ])('steps from a large number with decimals (%d)', (value, min, up, down) => {
      render(
        <InputNumber
          aria-label="Price"
          defaultValue={value}
          locale="en-US"
          min={min}
          step={0.01}
        />,
      );

      press('ArrowUp');
      expect(getField().value).toBe(up);

      press('ArrowDown');
      press('ArrowDown');
      expect(getField().value).toBe(down);
    });

    it('moves to the next value of the step grid, as type="number" does', () => {
      render(
        <InputNumber aria-label="Quantity" defaultValue={3} locale="en-US" min={1} step={2} />,
      );

      press('ArrowUp');
      expect(getField().value).toBe('5');

      press('PageUp');
      expect(getField().value).toBe('25');

      render(<InputNumber aria-label="Even" defaultValue={3} locale="en-US" step={2} />);

      const even = screen.getByRole('spinbutton', { name: 'Even' });

      fireEvent.keyDown(even, { key: 'ArrowUp' });
      expect((even as HTMLInputElement).value).toBe('4');

      fireEvent.keyDown(even, { key: 'ArrowDown' });
      expect((even as HTMLInputElement).value).toBe('2');
    });

    it('leaves the keys to the text field with a modifier', () => {
      render(<InputNumber aria-label="Quantity" defaultValue={1} locale="en-US" />);

      fireEvent.keyDown(getField(), { key: 'ArrowUp', metaKey: true });
      fireEvent.keyDown(getField(), { key: 'ArrowUp', altKey: true });

      expect(getField().value).toBe('1');
    });

    it('leaves Shift with a key to the text field, which selects', () => {
      render(<InputNumber aria-label="Quantity" defaultValue={5} locale="en-US" max={9} min={1} />);

      for (const key of ['Home', 'End', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown']) {
        // `true`: the browser's own action is not prevented.
        expect(fireEvent.keyDown(getField(), { key, shiftKey: true })).toBe(true);
      }

      expect(getField().value).toBe('5');
    });

    it("runs the consumer's onKeyDown first, and lets it cancel the step", () => {
      render(
        <InputNumber
          aria-label="Quantity"
          defaultValue={1}
          locale="en-US"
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

      render(
        <InputNumber
          aria-label="Quantity"
          defaultValue={1}
          locale="en-US"
          onValueChange={onValueChange}
        />,
      );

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
          locale="en-US"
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
          locale="en-US"
          onValueChange={onValueChange}
        />,
      );
      press('ArrowUp');

      expect(onValueChange).not.toHaveBeenCalled();
      expect(getField().value).toBe('1');
    });
  });

  describe('format', () => {
    it('keeps the text selected when the focus selects it, so typing replaces the number', () => {
      render(
        <InputNumber
          aria-label="Price"
          defaultValue={1234.5}
          format={{ style: 'currency', currency: 'EUR' }}
          locale="en-US"
        />,
      );

      const field = getField();

      field.select();
      fireEvent.focus(field);

      expect(field.value).toBe('1234.5');
      expect(field.selectionStart).toBe(0);
      expect(field.selectionEnd).toBe(6);
    });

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

    describe('rounding', () => {
      const euros = { style: 'currency', currency: 'EUR' } as const;
      // These options are not in the types of the ES version the package targets.
      const rounding = (options: object): Intl.NumberFormatOptions => ({ ...euros, ...options });
      const enter = (text: string, props: Partial<InputNumberProps>) => {
        const onValueChange = vi.fn();
        const { container, unmount } = render(
          <InputNumber
            aria-label="Price"
            locale="en-US"
            name="price"
            onValueChange={onValueChange}
            {...props}
          />,
        );

        fireEvent.focus(getField());
        type(text);
        fireEvent.blur(getField());

        const shown = getField().value;
        const submitted = container.querySelector<HTMLInputElement>('[name="price"]')?.value;

        unmount();

        return { onValueChange, shown, submitted };
      };

      it('rounds a typed number to what the format shows, on blur', () => {
        const { onValueChange, shown, submitted } = enter('1.239', { format: euros, step: 0.01 });

        expect(shown).toBe('€1.24');
        expect(submitted).toBe('1.24');
        expect(onValueChange).toHaveBeenLastCalledWith(
          1.24,
          expect.objectContaining({ reason: 'blur' }),
        );
      });

      it.each<[string, Partial<InputNumberProps>, string, string]>([
        // The formatter rounds the decimal number, not its binary one, which is a bit under.
        ['1.005', { format: euros }, '€1.01', '1.01'],
        ['-0.001', { format: euros }, '€0.00', '0'],
        ['12.5', { format: { style: 'currency', currency: 'JPY' } }, '¥13', '13'],
        ['12.34', { format: { style: 'percent' }, step: 0.01 }, '12%', '0.12'],
        ['1.26', { format: { maximumFractionDigits: 1 } }, '1.3', '1.3'],
        // The format decides how to round.
        ['1.239', { format: rounding({ roundingMode: 'trunc' }) }, '€1.23', '1.23'],
        ['1.231', { format: rounding({ roundingMode: 'ceil' }) }, '€1.24', '1.24'],
        ['1.23', { format: rounding({ roundingIncrement: 5 }) }, '€1.25', '1.25'],
        // The limits still win.
        ['9.999', { format: euros, max: 9.99 }, '€9.99', '9.99'],
      ])('rounds %s with %o', (text, props, shown, submitted) => {
        expect(enter(text, props)).toMatchObject({ shown, submitted });
      });

      it.each<[string, Partial<InputNumberProps>, string]>([
        ['1.239', { step: 0.01 }, '1.239'],
        ['1.239', { format: euros, step: 0.001 }, '1.239'],
        ['1234', { format: { notation: 'compact' } }, '1234'],
        ['1234', { format: { maximumSignificantDigits: 2 } }, '1234'],
      ])('keeps every digit of %s with %o', (text, props, submitted) => {
        expect(enter(text, props).submitted).toBe(submitted);
      });

      it('rounds on Enter, before the form is submitted', () => {
        const onValueChange = vi.fn();

        render(
          <InputNumber
            aria-label="Price"
            format={euros}
            locale="en-US"
            onValueChange={onValueChange}
          />,
        );

        fireEvent.focus(getField());
        type('1.239');
        fireEvent.keyDown(getField(), { key: 'Enter' });

        expect(getField().value).toBe('1.24');
        expect(onValueChange).toHaveBeenLastCalledWith(
          1.24,
          expect.objectContaining({ reason: 'keyboard' }),
        );
      });

      it('rounds what a step adds to a typed number', () => {
        render(
          <InputNumber
            aria-label="Price"
            format={euros}
            locale="en-US"
            max={100}
            min={0}
            step={0.01}
          />,
        );

        fireEvent.focus(getField());
        type('1.239');
        fireEvent.keyDown(getField(), { key: 'PageUp' });

        expect(getField().value).toBe('1.34');
      });

      it('leaves a value that was not typed as it is', () => {
        const onValueChange = vi.fn();

        render(
          <InputNumber
            aria-label="Price"
            defaultValue={1.239}
            format={euros}
            locale="en-US"
            onValueChange={onValueChange}
          />,
        );

        fireEvent.focus(getField());
        expect(getField().value).toBe('1.239');
        fireEvent.blur(getField());

        expect(onValueChange).not.toHaveBeenCalled();
      });
    });

    it('shows the precision of the step without a format', () => {
      render(<InputNumber aria-label="Price" defaultValue={1.5} locale="en-US" step={0.01} />);

      expect(getField().value).toBe('1.50');
      expect(getField().hasAttribute('aria-valuetext')).toBe(false);
    });
  });

  describe('locale', () => {
    it('shows and reads numbers with the separators of the locale', () => {
      const onValueChange = vi.fn();

      render(
        <InputNumber
          aria-label="Weight"
          defaultValue={1.5}
          locale="es-ES"
          onValueChange={onValueChange}
          step={0.01}
        />,
      );

      expect(getField().value).toBe('1,50');

      type('1234,75');
      expect(onValueChange).toHaveBeenLastCalledWith(1234.75, expect.anything());

      type('1.234');
      expect(onValueChange).toHaveBeenLastCalledWith(1234, expect.anything());
    });

    it('formats in the locale, and edits in it', () => {
      render(
        <InputNumber
          aria-label="Price"
          defaultValue={1234.5}
          format={{ style: 'currency', currency: 'EUR' }}
          locale="de-DE"
        />,
      );

      expect(getField().value).toBe('1.234,50\u00a0€');

      fireEvent.focus(getField());
      expect(getField().value).toBe('1234,5');
    });

    it('uses the digits of the locale', () => {
      render(<InputNumber aria-label="Quantity" defaultValue={12} locale="ar-EG" />);

      expect(getField().value).toBe('\u0661\u0662');
      expect(getField().getAttribute('aria-valuenow')).toBe('12');
    });

    it('edits a percentage as the number it shows', () => {
      const onValueChange = vi.fn();

      render(
        <InputNumber
          aria-label="Discount"
          defaultValue={0.15}
          format={{ style: 'percent' }}
          locale="en-US"
          onValueChange={onValueChange}
          step={0.01}
        />,
      );

      expect(getField().value).toBe('15%');
      expect(getField().inputMode).toBe('numeric');

      fireEvent.focus(getField());
      expect(getField().value).toBe('15');

      fireEvent.keyDown(getField(), { key: 'ArrowUp' });
      expect(getField().value).toBe('16');
      expect(onValueChange).toHaveBeenLastCalledWith(0.16, expect.anything());

      type('7.5');
      expect(onValueChange).toHaveBeenLastCalledWith(0.075, expect.anything());
    });

    it('renders the server HTML in en-US without a locale, so hydration matches', () => {
      const html = renderToString(
        <InputNumber aria-label="Weight" defaultValue={1.5} step={0.1} />,
      );

      expect(html).toContain('value="1.5"');
    });
  });

  it('is ready to edit when it had the focus before the page hydrated', async () => {
    const element = (
      <InputNumber
        aria-label="Discount"
        defaultValue={0.15}
        format={{ style: 'percent' }}
        locale="en-US"
        step={0.01}
      />
    );
    const container = document.createElement('div');

    container.innerHTML = renderToString(element);
    document.body.append(container);
    getField().focus();
    expect(getField().value).toBe('15%');

    const { unmount } = await act(async () => render(element, { container, hydrate: true }));

    expect(getField().value).toBe('15');
    type('155');
    expect(getField().value).toBe('155');

    unmount();
    container.remove();
  });

  describe('typed in before the page hydrates', () => {
    const hydrate = async (
      element: ReactElement,
      text: string,
      { focused = true, selection = text.length } = {},
    ) => {
      const container = document.body.appendChild(document.createElement('div'));

      container.innerHTML = renderToString(element);

      if (focused) {
        getField().focus();
      }

      getField().value = text;
      getField().setSelectionRange(selection, selection);

      const { unmount } = await act(async () => render(element, { container, hydrate: true }));

      onTestFinished(() => {
        unmount();
        container.remove();
      });
    };

    it.each([
      ['a number', {}, '12', '12', 12],
      ['a number over another one', { defaultValue: 2 }, '12', '12', 12],
      ['no number', { defaultValue: 2 }, '', '', null],
      ['a number out of the limits', { max: 10 }, '12', '12', 12],
      ['a number with letters', {}, '12a', '12', 12],
    ])('keeps %s, and says so once', async (_, props, text, shown, value) => {
      const onValueChange = vi.fn();

      await hydrate(
        <InputNumber
          aria-label="Quantity"
          locale="en-US"
          name="quantity"
          onValueChange={onValueChange}
          {...props}
        />,
        text,
      );

      expect(getField().value).toBe(shown);
      expect(onValueChange.mock.calls).toEqual([[value, { reason: 'input', event: undefined }]]);
      expect(document.querySelector<HTMLInputElement>('[name="quantity"]')?.value).toBe(
        value === null ? '' : String(value),
      );

      // It goes on as if it had been typed after.
      type('7');
      expect(getField().value).toBe('7');
      expect(onValueChange).toHaveBeenLastCalledWith(7, expect.anything());
    });

    it('leaves the caret where it was', async () => {
      await hydrate(<InputNumber aria-label="Quantity" locale="en-US" />, '1234', { selection: 2 });

      expect(getField().value).toBe('1234');
      expect(getField().selectionStart).toBe(2);
    });

    it('keeps it in a controlled field', async () => {
      const onValueChange = vi.fn();

      await hydrate(<Controlled onValueChange={onValueChange} />, '12');

      expect(getField().value).toBe('12');
      expect(screen.getByTestId('value').textContent).toBe('12');
      expect(onValueChange).toHaveBeenCalledOnce();
    });

    it('shows the value of a parent that rejects it', async () => {
      await hydrate(<Picky accept={() => false} />, '12');

      expect(getField().value).toBe('5');
    });

    it.each([
      ['corrects', false, '€10.00', 10],
      ['keeps', true, '€12.00', 12],
    ])('%s a number out of the limits in a field the user left', async (_, keep, shown, value) => {
      const onValueChange = vi.fn();

      await hydrate(
        <InputNumber
          aria-label="Price"
          format={{ currency: 'EUR', style: 'currency' }}
          keepOutOfRange={keep}
          locale="en-US"
          max={10}
          onValueChange={onValueChange}
        />,
        '12',
        { focused: false },
      );

      expect(getField().value).toBe(shown);
      expect(onValueChange.mock.calls).toEqual([
        [12, { reason: 'input', event: undefined }],
        ...(keep ? [] : [[value, { reason: 'blur', event: undefined }]]),
      ]);
      expect(getField().getAttribute('aria-invalid')).toBe(keep ? 'true' : null);
    });

    it('renders the typed number before it corrects it, for a parent that compares them', async () => {
      await hydrate(<Corrected />, '500', { focused: false });

      expect(screen.getByRole('status').textContent).toBe('500 corrected to 12');
    });

    it('marks a text that is not a number when the form is sent, with the error of the consumer', async () => {
      const onInvalid = vi.fn();

      await hydrate(
        <InputNumber aria-label="Quantity" locale="en-US" onInvalid={onInvalid} />,
        '-',
        {
          focused: false,
        },
      );

      expect(getField().value).toBe('-');
      expect(getField().getAttribute('aria-invalid')).toBe('false');

      act(() => {
        getField().checkValidity();
      });
      expect(onInvalid).toHaveBeenCalledOnce();
      expect(getField().getAttribute('aria-invalid')).toBe('true');
    });

    it.each([
      ['reads it in the locale of the browser', undefined, '2,5', '2,5', 2.5],
      ['reads it there over a number of the server', 2.5, '3,7', '3,7', 3.7],
      ['keeps the value when the locales read two numbers', 2.5, '2.505', '2,5', 2.5],
    ])('%s', async (_, defaultValue, text, shown, value) => {
      const NumberFormat = Intl.NumberFormat;

      vi.spyOn(Intl, 'NumberFormat').mockImplementation(
        class extends NumberFormat {
          constructor(locale?: Intl.LocalesArgument, options?: Intl.NumberFormatOptions) {
            super(locale ?? 'es-ES', options);
          }
        } as typeof Intl.NumberFormat,
      );
      onTestFinished(() => {
        vi.restoreAllMocks();
      });

      await hydrate(
        <InputNumber aria-label="Weight" defaultValue={defaultValue} step={0.1} />,
        text,
      );

      expect(getField().value).toBe(shown);
      expect(getField().getAttribute('aria-valuenow')).toBe(String(value));
    });

    it.each([
      ['drops a change of a text that is not the whole number', '1.2K5', '1200'],
      ['keeps a number that replaces it', '500', '500'],
    ])('%s', async (_, text, shown) => {
      await hydrate(
        <InputNumber
          aria-label="Followers"
          defaultValue={1200}
          format={{ notation: 'compact' }}
          locale="en-US"
        />,
        text,
      );

      expect(getField().value).toBe(shown);
    });

    it('keeps a decimal that is still being typed', async () => {
      const onValueChange = vi.fn();

      await hydrate(
        <InputNumber
          aria-label="Weight"
          defaultValue={2}
          locale="en-US"
          onValueChange={onValueChange}
          step={0.1}
        />,
        '2.',
      );

      expect(getField().value).toBe('2.');
      expect(onValueChange).not.toHaveBeenCalled();
    });

    it.each([
      ['another value', { value: 5 }, '5'],
      ['no value', { value: null }, ''],
      ['another value, read-only', { readOnly: true, value: 5 }, '5'],
    ])('takes no HTML of the server with %s for a typed number', async (_, props, shown) => {
      const container = document.body.appendChild(document.createElement('div'));
      const onValueChange = vi.fn();

      container.innerHTML = renderToString(
        <InputNumber aria-label="Quantity" locale="en-US" value={3} />,
      );
      // React warns about the mismatch.
      console.error = vi.fn();

      const { unmount } = await act(async () =>
        render(
          <InputNumber
            aria-label="Quantity"
            locale="en-US"
            onValueChange={onValueChange}
            {...props}
          />,
          { container, hydrate: true },
        ),
      );

      expect(getField().value).toBe(shown);
      expect(onValueChange).not.toHaveBeenCalled();
      unmount();
      container.remove();
    });
  });

  it('shows a value changed from outside while the user types', () => {
    const { rerender } = render(
      <InputNumber aria-label="Quantity" locale="en-US" onValueChange={() => {}} value={1} />,
    );

    fireEvent.focus(getField());
    type('12');
    rerender(
      <InputNumber aria-label="Quantity" locale="en-US" onValueChange={() => {}} value={3} />,
    );

    expect(getField().value).toBe('3');
  });

  it('shows the controlled value when the parent rejects a step', () => {
    render(<InputNumber aria-label="Quantity" locale="en-US" onValueChange={() => {}} value={5} />);

    fireEvent.focus(getField());
    fireEvent.keyDown(getField(), { key: 'ArrowUp' });

    expect(getField().value).toBe('5');
    expect(getField().getAttribute('aria-valuenow')).toBe('5');
  });

  it("keeps the consumer's aria-valuetext", () => {
    render(
      <InputNumber
        aria-label="Weight"
        aria-valuetext="1 kilogram"
        defaultValue={1}
        locale="en-US"
      />,
    );

    expect(getField().getAttribute('aria-valuetext')).toBe('1 kilogram');
  });

  it('steps by a largeStep finer than step', () => {
    render(<InputNumber aria-label="Quantity" defaultValue={1} largeStep={0.25} locale="en-US" />);

    fireEvent.keyDown(getField(), { key: 'PageUp' });

    expect(getField().value).toBe('1.25');
  });

  it.each([
    [0.07, '0.7'],
    [0.28, '2.8'],
    [0.57, '5.7'],
    [1e-7, '0.000001'],
  ])('takes ten steps of %d with Page Up, with no extra decimals', (step, expected) => {
    render(<InputNumber aria-label="Quantity" defaultValue={0} locale="en-US" step={step} />);

    fireEvent.keyDown(getField(), { key: 'PageUp' });

    expect(Number(getField().value)).toBe(Number(expected));
  });

  it('stops at a max that is out of the grid of step', () => {
    render(
      <InputNumber
        aria-label="Quantity"
        defaultValue={9}
        locale="en-US"
        max={10}
        min={0}
        step={3}
      />,
    );

    fireEvent.keyDown(getField(), { key: 'ArrowUp' });
    expect(getField().value).toBe('10');

    fireEvent.keyDown(getField(), { key: 'ArrowDown' });
    expect(getField().value).toBe('9');
  });

  it('keeps very large numbers on focus and blur', () => {
    render(<InputNumber aria-label="Quantity" defaultValue={1e21} locale="en-US" />);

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
    const { rerender } = render(
      <InputNumber aria-label="Quantity" defaultValue={1} locale="en-US" />,
    );

    act(() => getField().focus());
    fireEvent.wheel(getField(), { deltaY: -100 });
    expect(getField().value).toBe('1');

    rerender(
      <InputNumber aria-label="Quantity" defaultValue={1} enableWheelChange locale="en-US" />,
    );

    fireEvent.wheel(getField(), { deltaY: -100 });
    expect(getField().value).toBe('2');

    act(() => getField().blur());
    fireEvent.wheel(getField(), { deltaY: 100 });
    expect(getField().value).toBe('2');
  });

  it.each([
    ['typing', () => fireEvent.input(getField(), { target: { value: '12' } }), '12'],
    ['a step', () => fireEvent.keyDown(getField(), { key: 'ArrowUp' }), '2'],
  ])('keeps the value of %s when onValueChange moves the focus', (_, change, expected) => {
    const onValueChange = vi.fn((value: number | null) => {
      if (value !== null && value > 1) {
        getField().blur();
      }
    });

    render(<InputNumber aria-label="Code" locale="en-US" onValueChange={onValueChange} />);

    act(() => getField().focus());
    type('1');
    change();

    expect(getField().value).toBe(expected);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  describe('wheel', () => {
    // Returns whether the page is left to scroll.
    const wheel = (init: WheelEventInit) => fireEvent.wheel(getField(), init);

    it('leaves the zoom alone (Ctrl with the wheel, or a pinch on a trackpad)', () => {
      render(<Wheel />);
      act(() => getField().focus());

      const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -100 });

      // happy-dom leaves the modifiers out of its wheel events.
      Object.defineProperty(event, 'ctrlKey', { value: true });

      expect(fireEvent(getField(), event)).toBe(true);
      expect(getField().value).toBe('5');
    });

    it.each([{ readOnly: true }, { disabled: true, focusable: true }])(
      'lets the page scroll when the value cannot change (%o)',
      (props) => {
        render(<Wheel {...props} />);
        act(() => getField().focus());

        expect(wheel({ deltaY: -100 })).toBe(true);
        expect(getField().value).toBe('5');
      },
    );

    it('steps once per notch of a mouse wheel, in pixels or in lines', () => {
      render(<Wheel />);
      act(() => getField().focus());

      for (let notch = 0; notch < 3; notch++) {
        expect(wheel({ deltaY: -100 })).toBe(false);
      }

      expect(getField().value).toBe('8');

      wheel({ deltaMode: 1, deltaY: 1 });
      wheel({ deltaMode: 1, deltaY: 1 });
      expect(getField().value).toBe('6');
    });

    it('steps once per notch with the page zoomed, which makes them shorter', () => {
      vi.stubGlobal('devicePixelRatio', 4);
      render(<Wheel />);
      act(() => getField().focus());

      for (let notch = 0; notch < 4; notch++) {
        wheel({ deltaY: -25 });
      }

      vi.unstubAllGlobals();
      expect(getField().value).toBe('9');
    });

    it('adds up the small movements of a trackpad', () => {
      render(<Wheel />);
      act(() => getField().focus());

      for (let event = 0; event < 20; event++) {
        expect(wheel({ deltaY: -5 })).toBe(false);
      }

      // A step when it starts, and one more after each 50 pixels: 95 are left.
      expect(getField().value).toBe('7');

      // Not at once in the other direction: a finger is never quite still.
      wheel({ deltaY: 5 });
      expect(getField().value).toBe('7');
      wheel({ deltaY: 45 });
      expect(getField().value).toBe('6');
    });

    it('works in a shadow root and in an iframe', () => {
      const frame = document.createElement('iframe');
      const host = document.createElement('div');

      document.body.append(frame, host);

      const inFrame = frame.contentDocument?.createElement('div') as HTMLElement;
      const inShadow = document.createElement('div');

      frame.contentDocument?.body.append(inFrame);
      host.attachShadow({ mode: 'open' }).append(inShadow);

      for (const container of [inFrame, inShadow]) {
        const { unmount } = render(<Wheel />, { container });
        const field = container.querySelector('input') as HTMLInputElement;

        act(() => field.focus());
        fireEvent.wheel(field, { deltaY: -100 });
        expect(field.value).toBe('6');
        unmount();
      }

      frame.remove();
      host.remove();
    });
  });

  it('runs no key handler while it is disabled and focusable', () => {
    const onKeyDown = vi.fn();

    render(<InputNumber aria-label="Quantity" disabled focusable onKeyDown={onKeyDown} />);
    fireEvent.keyDown(getField(), { key: 'ArrowUp' });

    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it('sets the disabled, read-only and invalid states like Input', () => {
    const { rerender } = render(<InputNumber aria-label="Quantity" disabled locale="en-US" />);

    expect(getField().disabled).toBe(true);
    expect(getField().hasAttribute('data-disabled')).toBe(true);

    rerender(<InputNumber aria-label="Quantity" disabled focusable invalid locale="en-US" />);

    expect(getField().disabled).toBe(false);
    expect(getField().readOnly).toBe(true);
    expect(getField().getAttribute('aria-disabled')).toBe('true');
    expect(getField().getAttribute('aria-invalid')).toBe('true');
    expect(getField().hasAttribute('data-invalid')).toBe(true);
  });

  it.each([
    ['invalid', { invalid: true }],
    ['out of its limits', { defaultValue: 20, max: 10 }],
  ])('is announced as invalid with aria-invalid={undefined}, when %s', (_name, props) => {
    render(<InputNumber {...undefinedAriaInvalid} aria-label="Quantity" {...props} />);

    expect(getField().getAttribute('aria-invalid')).toBe('true');
  });

  it.each([false, 'grammar'] as const)('keeps aria-invalid={%j} over invalid', (ariaInvalid) => {
    render(<InputNumber aria-invalid={ariaInvalid} aria-label="Quantity" invalid />);

    expect(getField().getAttribute('aria-invalid')).toBe(String(ariaInvalid));
  });

  it.each([
    ['takes its own tabIndex with tabIndex={undefined}', undefined, '-1'],
    ['keeps the tabIndex it is given over its own', 0, '0'],
  ])('%s', (_name, tabIndex, expected) => {
    render(<InputNumber aria-label="Quantity" focusable={false} tabIndex={tabIndex} />);

    expect(getField().getAttribute('tabindex')).toBe(expected);
  });

  it('is announced as disabled with aria-disabled={false}', () => {
    render(<InputNumber aria-disabled={false} aria-label="Quantity" disabled focusable />);

    expect(getField().getAttribute('aria-disabled')).toBe('true');
  });
});
