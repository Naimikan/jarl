import { render } from '@testing-library/react';
import { describe, expect, inject, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { Button } from '@/components/button';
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

describe('InputNumber with the theme, wherever input.css loads', () => {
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

  // The group clips what goes past its frame, so the ring has to be inside the button.
  it.each(
    [
      ...ORDERS,
      ['input-number', 'input', 'button'],
      ['button', 'input', 'input-number', 'button'],
    ].map((order) => [order.join(', '), order] as const),
  )('draws the focus ring of a rendered stepper button inside it (%s)', async (_, order) => {
    render(
      <>
        <ThemeStyles order={order} />
        <InputGroup>
          <InputNumber aria-label="Quantity" />
          <InputGroupAddon>
            <InputNumberIncrement render={<Button />} tabIndex={0} />
          </InputGroupAddon>
        </InputGroup>
      </>,
    );

    const button = page.getByRole('button', { name: 'Increase' }).element() as HTMLElement;

    // The keyboard first, so the browser shows the ring. Safari leaves buttons out of the Tab order.
    await userEvent.keyboard('{Tab}');
    button.focus();

    expect(button.matches(':focus-visible')).toBe(true);
    expect(getComputedStyle(button).outlineOffset).toBe('-2px');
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
