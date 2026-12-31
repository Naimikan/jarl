import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { InputGroup, InputGroupAddon } from '@/components/input';

import { NativeSelect } from './NativeSelect';
import type { NativeSelectProps } from '../types/NativeSelect.types';

const getSelect = () => screen.getByTestId('select') as HTMLSelectElement;
const getValues = () => [...getSelect().selectedOptions].map((option) => option.value);

const Meal = <V extends string = string, M extends boolean = false>(
  props: NativeSelectProps<V, M>,
) => (
  <NativeSelect<V, M> aria-label="Meal" data-testid="select" {...props}>
    <option value="">Choose a meal</option>
    <option value="meat">Meat</option>
    <optgroup label="From the sea">
      <option value="fish">Fish</option>
    </optgroup>
  </NativeSelect>
);

/** As the user does: the browser changes the options, and then sends the event. */
const choose = (...values: string[]) => {
  for (const option of getSelect().options) {
    option.selected = values.includes(option.value);
  }

  fireEvent.change(getSelect());
};

describe('NativeSelect', () => {
  it('renders a native select with its classes and no inline styles', () => {
    render(<Meal size={3} />);

    expect(getSelect().tagName).toBe('SELECT');
    expect(getSelect().className).toBe('jarl-input jarl-native-select');
    expect(getSelect().size).toBe(3);
    expect(getSelect().options).toHaveLength(3);
    expect(getSelect().hasAttribute('style')).toBe(false);
  });

  it("appends the consumer's className and passes the other props through", () => {
    render(<Meal autoComplete="off" className="custom" style={{ order: 1 }} />);

    expect(getSelect().className).toBe('jarl-input jarl-native-select custom');
    expect(getSelect().getAttribute('autocomplete')).toBe('off');
    expect(getSelect().style.order).toBe('1');
  });

  it('forwards the ref to the select, also inside an InputGroup', () => {
    const ref = createRef<HTMLSelectElement>();

    render(
      <InputGroup>
        <Meal ref={ref} />
      </InputGroup>,
    );

    expect(ref.current).toBe(getSelect());
  });

  it('takes the focus from a press on its InputGroup', () => {
    render(
      <InputGroup>
        <InputGroupAddon>Lunch</InputGroupAddon>
        <Meal />
      </InputGroup>,
    );

    fireEvent.mouseDown(screen.getByText('Lunch'));

    expect(document.activeElement).toBe(getSelect());
  });

  it('calls onChange with the event, then onValueChange with the value', () => {
    const calls: unknown[] = [];

    render(
      <Meal
        onChange={(event) => calls.push(event.type)}
        onValueChange={(value) => calls.push(value)}
      />,
    );
    choose('fish');

    expect(calls).toEqual(['change', 'fish']);
  });

  it('gives an array with multiple, in the order of the options', () => {
    const onValueChange = vi.fn();

    render(<Meal defaultValue={['fish']} multiple onValueChange={onValueChange} />);
    expect(getValues()).toEqual(['fish']);

    choose('fish', 'meat');
    expect(onValueChange).toHaveBeenLastCalledWith(['meat', 'fish'], expect.anything());

    choose();
    expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything());
  });

  it('follows the value when controlled, and stays in it when the state does not change', () => {
    const { rerender } = render(<Meal value="meat" />);

    choose('fish');
    expect(getSelect().value).toBe('meat');

    rerender(<Meal value="fish" />);
    expect(getSelect().value).toBe('fish');
  });

  it('shows its value when its option arrives later', () => {
    const { rerender } = render(<NativeSelect data-testid="select" value="fish" />);

    rerender(
      <NativeSelect data-testid="select" value="fish">
        <option value="meat">Meat</option>
        <option value="fish">Fish</option>
      </NativeSelect>,
    );

    expect(getSelect().value).toBe('fish');
  });

  it('shows the first option that can be chosen when no option has its value, as React does', () => {
    render(
      <>
        <select data-testid="react" onChange={() => undefined} value="soup">
          <option disabled value="">
            Choose a meal
          </option>
          <option value="meat">Meat</option>
        </select>
        <NativeSelect data-testid="select" value="soup">
          <option disabled value="">
            Choose a meal
          </option>
          <option value="meat">Meat</option>
        </NativeSelect>
      </>,
    );

    expect(getSelect().value).toBe('meat');
    expect((screen.getByTestId('react') as HTMLSelectElement).value).toBe('meat');
  });

  it('takes what React takes from code with no types: a number, null and an array of numbers', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const options = ['1', '3'].map((value) => <option key={value}>{value}</option>);
    const values = [{ value: 3 }, { value: null }, { multiple: true, value: [3] }] as object[];
    const example = (props: object) => (
      <>
        <select data-testid="react" {...props}>
          {options}
        </select>
        <NativeSelect data-testid="select" {...props}>
          {options}
        </NativeSelect>
      </>
    );

    for (const props of values) {
      const { rerender, unmount } = render(example(props));
      const both = ['react', 'select'].map((id) => screen.getByTestId(id) as HTMLSelectElement);

      expect(both[1]?.value).toBe(both[0]?.value);

      if (!('multiple' in props)) {
        for (const select of both) {
          select.value = '3';
        }
      }

      rerender(example(props));
      expect(both.map(({ value }) => value)).toEqual(['3', '3']);
      unmount();
    }

    expect(() => render(example({ multiple: true, value: null }))).not.toThrow();
    error.mockRestore();
  });

  it('marks an invalid value', () => {
    render(<Meal invalid />);

    expect(getSelect().getAttribute('aria-invalid')).toBe('true');
    expect(getSelect().dataset.invalid).toBe('true');
  });

  it('uses the native attribute when it is disabled', () => {
    render(<Meal disabled />);

    expect(getSelect().disabled).toBe(true);
    expect(getSelect().hasAttribute('aria-disabled')).toBe(false);
    expect(getSelect().dataset.disabled).toBe('true');
  });

  describe('disabled and focusable', () => {
    it('stays in the tab order, and does not block the form when it is empty', () => {
      render(<Meal disabled focusable required />);

      expect(getSelect().disabled).toBe(false);
      expect(getSelect().getAttribute('aria-disabled')).toBe('true');
      expect(getSelect().tabIndex).toBe(0);
      expect(getSelect().checkValidity()).toBe(true);
    });

    it.each([
      ['uncontrolled', { defaultValue: 'meat' }],
      ['controlled', { value: 'meat' }],
    ])('undoes a change, %s', (_, props) => {
      const onValueChange = vi.fn();
      const onFormChange = vi.fn();

      render(
        <form onChange={onFormChange}>
          <Meal
            {...props}
            disabled
            focusable
            onChange={onValueChange}
            onValueChange={onValueChange}
          />
        </form>,
      );
      choose('fish');

      expect(getSelect().value).toBe('meat');
      expect(onValueChange).not.toHaveBeenCalled();
      expect(onFormChange).not.toHaveBeenCalled();
    });

    // The app can render between the two events of a choice.
    it('undoes the choice before anything sees it', () => {
      const onInput = vi.fn();

      render(
        <form onInput={onInput}>
          <Meal defaultValue="meat" disabled focusable onInput={onInput} />
        </form>,
      );
      getSelect().value = 'fish';
      fireEvent.input(getSelect());

      expect(getSelect().value).toBe('meat');
      expect(onInput).not.toHaveBeenCalled();
    });

    it('undoes a change with multiple', () => {
      render(<Meal defaultValue={['meat', 'fish']} disabled focusable multiple />);
      choose('');

      expect(getValues()).toEqual(['meat', 'fish']);
    });

    it('goes back to the value it had when it was disabled', () => {
      const { rerender } = render(<Meal defaultValue="meat" />);

      choose('fish');
      rerender(<Meal defaultValue="meat" disabled focusable />);
      choose('');

      expect(getSelect().value).toBe('fish');
    });

    it.each([
      [{ key: 'ArrowDown' }, true],
      [{ altKey: true, key: 'ArrowDown' }, true],
      [{ key: ' ' }, true],
      [{ key: 'Enter' }, true],
      [{ key: 'f' }, true],
      [{ ctrlKey: true, key: 'a' }, true],
      [{ key: 'Home', shiftKey: true }, true],
      [{ key: 'Tab' }, false],
      [{ key: 'Escape' }, false],
      [{ key: 'F5' }, false],
      [{ altKey: true, key: 'ArrowLeft' }, false],
      [{ ctrlKey: true, key: 'f' }, false],
      [{ key: 'r', metaKey: true }, false],
    ])('takes the key %o: %s', (init, taken) => {
      render(<Meal disabled focusable />);

      const event = createEvent.keyDown(getSelect(), init);
      fireEvent(getSelect(), event);

      expect(event.defaultPrevented).toBe(taken);
    });

    it('does not open with the main button, and takes the focus', () => {
      render(<Meal disabled focusable />);

      expect(fireEvent.mouseDown(getSelect())).toBe(false);
      expect(document.activeElement).toBe(getSelect());
      expect(fireEvent.mouseDown(getSelect(), { button: 2 })).toBe(true);
    });
  });

  it('gives onValueChange the type of its value', () => {
    type Order = 'newest' | 'price';
    interface OwnProps extends NativeSelectProps {
      error?: string;
    }
    type FewerProps = Omit<NativeSelectProps, 'invalid'>;

    const own: OwnProps = {};
    const fewer: FewerProps = {};
    const order = 'newest' as Order;
    const orders = [order];
    const setOrder = (_: Order) => {};
    const setOrders = (_: Order[]) => {};
    const setEither = (_: string | string[]) => {};
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <>
        <NativeSelect onValueChange={setOrder} value={order} />
        <NativeSelect multiple onValueChange={setOrders} value={orders} />
        <NativeSelect<Order> defaultValue="newest" onValueChange={setOrder} />
        <NativeSelect multiple={orders.length > 1} onValueChange={setEither} />
        <NativeSelect {...own} />
        <NativeSelect {...fewer} />
        {/* @ts-expect-error an array goes with `multiple` */}
        <NativeSelect value={orders} />
        {/* @ts-expect-error a single value goes without `multiple` */}
        <NativeSelect defaultValue="newest" multiple />
        {/* @ts-expect-error the value of an option is a string */}
        <NativeSelect defaultValue={3} />
        {/* @ts-expect-error a value that the state does not have */}
        <NativeSelect<Order> defaultValue="name" />
      </>,
    );
    // React warns about the array without `multiple`, and the string with it.
    error.mockRestore();

    expect(screen.getAllByRole('combobox').length).toBeGreaterThan(0);
  });
});
