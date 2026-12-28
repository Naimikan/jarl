import { fireEvent, render } from '@testing-library/react';
import { type CSSProperties, cloneElement, type ReactElement } from 'react';
import { describe, expect, inject, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { Button, type ButtonProps } from '@/components/button';
import { InputGroup, InputGroupAddon } from '@/components/input';

import { InputNumber } from './InputNumber';
import { InputNumberDecrement } from './InputNumberDecrement';
import { InputNumberIncrement } from './InputNumberIncrement';

/** The styles of `@jarl-ui/theme`, without its colors, in the order the app loads the files. */
const ThemeStyles = ({ order }: { order: string[] }) => (
  <style>{order.map((name) => inject('themeStyles')[name]).join('\n')}</style>
);

const ORDERS = [
  ['button', 'input', 'input-number'],
  ['button', 'input-number', 'input'],
  // `index.css`, and then the file of one component again.
  ['button', 'input', 'input-number', 'input'],
];

describe('InputNumber with the theme, in any load order', () => {
  it.each(ORDERS.map((order) => [order.join(', '), order] as const))(
    'keeps its digits the same width (%s)',
    (_, order) => {
      render(
        <>
          <ThemeStyles order={order} />
          <InputNumber aria-label="Guests" />
          <InputGroup>
            <InputNumber aria-label="Quantity" />
          </InputGroup>
        </>,
      );

      for (const name of ['Guests', 'Quantity']) {
        const field = page.getByRole('spinbutton', { name }).element();

        expect(getComputedStyle(field).fontVariantNumeric).toBe('tabular-nums');
      }
    },
  );

  it.each(ORDERS.map((order) => [order.join(', '), order] as const))(
    'fills its addon with the stepper buttons (%s)',
    (_, order) => {
      render(
        <>
          <ThemeStyles order={order} />
          <InputGroup>
            <InputNumber aria-label="Quantity" />
            <InputGroupAddon data-testid="native">
              <InputNumberDecrement />
              <InputNumberIncrement />
            </InputGroupAddon>
          </InputGroup>
          <InputGroup>
            <InputNumber aria-label="Seats" />
            <InputGroupAddon data-testid="rendered">
              <InputNumberDecrement render={<Button />} />
              <InputNumberIncrement render={<Button />} />
            </InputGroupAddon>
          </InputGroup>
        </>,
      );

      for (const id of ['native', 'rendered']) {
        expect(getComputedStyle(page.getByTestId(id).element()).padding).toBe('0px');
      }
    },
  );

  describe.each(
    [
      ...ORDERS,
      ['input-number', 'input', 'button'],
      ['button', 'input', 'input-number', 'button'],
    ].map((order) => [order.join(', '), order] as const),
  )('a stepper button rendered as a Button (%s)', (_, order) => {
    const renderStepper = (button: ReactElement<ButtonProps>) => {
      render(
        <>
          <style>
            {':root { --jarl-color-inverse: rgb(1, 1, 1); --jarl-color-on-inverse: rgb(2, 2, 2);'}
            {'--jarl-color-focus: rgb(3, 3, 3); --jarl-color-surface-disabled: rgb(4, 4, 4);'}
            {'--jarl-color-text: rgb(5, 5, 5);'}
            {'--jarl-palette-white: rgb(6, 6, 6); --jarl-palette-black: rgb(7, 7, 7); }'}
          </style>
          <ThemeStyles order={order} />
          <InputGroup>
            <InputNumber aria-label="Quantity" defaultValue={1} max={1} />
            <InputGroupAddon>
              <InputNumberDecrement render={button} tabIndex={0} />
              <InputNumberIncrement
                render={cloneElement(button, { focusable: true })}
                tabIndex={0}
              />
            </InputGroupAddon>
          </InputGroup>
        </>,
      );

      const get = (name: string) =>
        page.getByRole('button', { name }).element() as HTMLButtonElement;

      return { decrease: get('Decrease'), increase: get('Increase') };
    };

    it('has the shape of a stepper button', () => {
      const { decrease } = renderStepper(<Button />);
      const { borderRadius, borderWidth, padding } = getComputedStyle(decrease);

      expect([borderRadius, borderWidth, padding]).toEqual(['0px', '0px', '0px']);
    });

    it('has the colors of its variant', () => {
      const { decrease, increase } = renderStepper(<Button data-variant="solid" />);

      expect(getComputedStyle(decrease).backgroundColor).toBe('rgb(1, 1, 1)');
      expect(getComputedStyle(decrease).color).toBe('rgb(2, 2, 2)');
      // At its limit.
      expect(getComputedStyle(increase).backgroundColor).toBe('rgb(4, 4, 4)');
    });

    // The group clips what goes past its frame, and the color of the ring may be the one of the fill.
    it.each([
      ['solid', <Button data-variant="solid" key="solid" />],
      // Solid too: that is what a color gives without a variant.
      ['a color', <Button data-color="blue" key="blue" />],
      ['no variant', <Button key="default" />],
    ])('draws its focus ring inside, in the color of its icon: %s', async (_name, button) => {
      const { decrease, increase } = renderStepper(button);

      // The keyboard first, so the browser shows the ring. Safari leaves buttons out of the Tab order.
      await userEvent.keyboard('{Tab}');
      decrease.focus();
      expect(decrease.matches(':focus-visible')).toBe(true);
      expect(getComputedStyle(decrease).outlineOffset).toBe('-2px');
      expect(getComputedStyle(decrease).outlineColor).toBe(getComputedStyle(decrease).color);
      expect(getComputedStyle(decrease).outlineColor).not.toBe('rgb(3, 3, 3)');

      // At its limit, on the gray fill of a disabled button.
      increase.focus();
      expect(getComputedStyle(increase).outlineOffset).toBe('-2px');
      expect(getComputedStyle(increase).outlineColor).toBe('rgb(3, 3, 3)');
    });

    it('takes your variables of the focus ring', async () => {
      const style = {
        '--jarl-button-focus-outline-color': 'rgb(9, 9, 9)',
        '--jarl-button-focus-outline-offset': '1px',
      } as CSSProperties;
      const { decrease } = renderStepper(<Button data-variant="solid" style={style} />);

      await userEvent.keyboard('{Tab}');
      decrease.focus();
      expect(getComputedStyle(decrease).outlineColor).toBe('rgb(9, 9, 9)');
      expect(getComputedStyle(decrease).outlineOffset).toBe('1px');
    });

    it('takes your own CSS', () => {
      render(<style>{'.inset { border: 3px solid; border-radius: 5px; padding: 1px; }'}</style>);
      const { decrease } = renderStepper(<Button className="inset" />);
      const { borderRadius, borderWidth, padding } = getComputedStyle(decrease);

      expect([borderRadius, borderWidth, padding]).toEqual(['5px', '3px', '1px']);
    });
  });

  it('lets the CSS of the app, outside the layer, win', () => {
    render(
      <>
        <style>
          {'.jarl-input-number { font-variant-numeric: normal; }'}
          {'.jarl-input-group-addon { padding: 6px; }'}
        </style>
        <ThemeStyles order={['button', 'input', 'input-number']} />
        <InputGroup>
          <InputNumber aria-label="Quantity" />
          <InputGroupAddon data-testid="addon">
            <InputNumberIncrement render={<Button />} />
          </InputGroupAddon>
        </InputGroup>
      </>,
    );

    const field = page.getByRole('spinbutton', { name: 'Quantity' }).element();

    expect(getComputedStyle(field).fontVariantNumeric).toBe('normal');
    expect(getComputedStyle(page.getByTestId('addon').element()).padding).toBe('6px');
  });
});

// happy-dom does not match `:disabled` on a button inside a disabled `<fieldset>`.
it('stops holding a stepper button when its fieldset is disabled', async () => {
  const getForm = (disabled: boolean) => (
    <fieldset disabled={disabled}>
      <InputGroup>
        <InputNumber aria-label="Quantity" defaultValue={0} />
        <InputNumberIncrement />
      </InputGroup>
    </fieldset>
  );
  const { rerender } = render(getForm(false));
  const field = page.getByRole('spinbutton').element() as HTMLInputElement;

  fireEvent.pointerDown(page.getByRole('button', { name: 'Increase' }).element(), {
    button: 0,
    pointerType: 'mouse',
  });
  await expect.poll(() => Number(field.value)).toBeGreaterThan(2);

  rerender(getForm(true));
  const { value } = field;

  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(field.value).toBe(value);
});
