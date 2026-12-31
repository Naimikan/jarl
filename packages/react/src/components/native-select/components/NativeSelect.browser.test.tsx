import { cleanup, render } from '@testing-library/react';
import { describe, expect, inject, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import type { ComponentProps, CSSProperties, ReactNode } from 'react';

import { type Device, simulate } from '@/__tests__/theme.test-utils';
import { Button } from '@/components/button';
import { Field, FieldLabel } from '@/components/field';
import { Input, InputGroup, InputGroupAddon } from '@/components/input';

import { NativeSelect } from './NativeSelect';
import type { NativeSelectProps } from '../types/NativeSelect.types';

const MOUSE = { hover: 'hover', pointer: 'fine' };
const TOUCH = { hover: 'none', pointer: 'coarse' };
const styles = Object.values(inject('themeStyles')).join('');
const COLORS =
  ':root { --jarl-color-text: rgb(1 1 1); --jarl-color-text-disabled: rgb(2 2 2); --jarl-color-on-inverse: rgb(7 7 7); }';

const show = (children: ReactNode, device = MOUSE as Device, props?: ComponentProps<'div'>) => {
  const { container } = render(
    <>
      <style>{COLORS + simulate(styles, device)}</style>
      <div {...props} style={{ font: '16px/1.5 sans-serif', inlineSize: 400, ...props?.style }}>
        {children}
      </div>
    </>,
  );
  const get = (selector = 'select') => container.querySelector(selector) as HTMLElement;

  return {
    box: (selector?: string) => get(selector).getBoundingClientRect(),
    css: (selector?: string) => getComputedStyle(get(selector)),
    get,
  };
};

const Days = <V extends string = string, M extends boolean = false>(
  props: NativeSelectProps<V, M>,
) => (
  <NativeSelect<V, M> aria-label="Day" name="day" {...props}>
    <option value="">Any day</option>
    <option value="mon">Monday</option>
    <option value="tue">Tuesday</option>
    <option value="wed">Wednesday</option>
  </NativeSelect>
);

const getSelect = () => page.getByLabelText('Day').element() as HTMLSelectElement;
const getValues = () => [...getSelect().selectedOptions].map((option) => option.value);
const isOpen = () => CSS.supports('selector(:open)') && getSelect().matches(':open');

describe('A disabled NativeSelect', () => {
  it('is not sent, unless it stays focusable', () => {
    const { get } = show(
      <form>
        <Days defaultValue="mon" disabled />
        <Days defaultValue="tue" disabled focusable name="locked" />
        <Days defaultValue={['mon', 'tue']} disabled focusable multiple name="all" />
      </form>,
    );

    expect([...new FormData(get('form') as HTMLFormElement)]).toEqual([
      ['locked', 'tue'],
      ['all', 'mon'],
      ['all', 'tue'],
    ]);
  });

  it.each([
    ['one value', { defaultValue: 'mon' }, ['mon']],
    ['multiple', { defaultValue: ['mon', 'tue'], multiple: true }, ['mon', 'tue']],
    ['size', { defaultValue: 'mon', size: 3 }, ['mon']],
  ] as [string, object, string[]][])(
    'that is focusable keeps its value from the mouse, touch and keys, with %s',
    async (_, props, expected) => {
      const onValueChange = vi.fn();

      show(
        <>
          <Days {...props} disabled focusable onValueChange={onValueChange} />
          <button type="button">After</button>
        </>,
      );

      // Playwright waits for a control with `aria-disabled` to be enabled.
      await userEvent.click(page.getByLabelText('Day'), { force: true });
      expect(isOpen()).toBe(false);
      await expect.element(page.getByLabelText('Day')).toHaveFocus();

      await userEvent.keyboard(
        '{ArrowDown}{End}w{Enter} {Shift>}{ArrowUp}{/Shift}{Control>}a{/Control}',
      );
      expect(isOpen()).toBe(false);
      expect(getValues()).toEqual(expected);
      expect(onValueChange).not.toHaveBeenCalled();

      await userEvent.tab();
      await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
    },
  );

  // The picker of a phone can open all the same: this is what it does.
  it('that is focusable undoes what a picker chooses', () => {
    show(<Days defaultValue="mon" disabled focusable />);
    getSelect().value = 'wed';
    getSelect().dispatchEvent(new Event('input', { bubbles: true }));
    getSelect().dispatchEvent(new Event('change', { bubbles: true }));

    expect(getSelect().value).toBe('mon');
  });
});

it('goes back to its first value with a reset, and stays in it when it is disabled and focusable', async () => {
  const children = (disabled: boolean) => (
    <form>
      <Days defaultValue="mon" disabled={disabled} focusable />
      <button type="reset">Reset</button>
    </form>
  );
  const { rerender } = render(children(false));

  await userEvent.selectOptions(page.getByLabelText('Day'), 'wed');
  rerender(children(true));
  await userEvent.click(page.getByRole('button', { name: 'Reset' }));
  expect(getSelect().value).toBe('mon');

  await userEvent.tab({ shift: true });
  getSelect().value = 'tue';
  getSelect().dispatchEvent(new Event('change', { bubbles: true }));
  expect(getSelect().value).toBe('mon');
});

it('gives the value chosen with the keyboard, and all of them with multiple', async () => {
  const onValueChange = vi.fn();

  show(<Days defaultValue={['mon']} multiple onValueChange={onValueChange} />);
  await userEvent.tab();
  await userEvent.keyboard('{ArrowDown}{Shift>}{ArrowDown}{/Shift}');

  expect(getValues()).toHaveLength(2);
  expect(onValueChange).toHaveBeenLastCalledWith(getValues(), expect.anything());
});

describe('NativeSelect with the theme', () => {
  // The browser matches `:read-only` for every select.
  it('has the background of an Input, and not of a read-only one', () => {
    const { css } = show(
      <>
        <style>
          {':root { --jarl-input-bg: rgb(3 3 3); --jarl-input-readonly-bg: rgb(4 4 4); }'}
        </style>
        <Days />
        <InputGroup className="group">
          <Days />
        </InputGroup>
        <Input aria-label="Name" readOnly />
      </>,
    );

    expect(css().backgroundColor).toBe('rgb(3, 3, 3)');
    expect(css('.group').backgroundColor).toBe('rgb(3, 3, 3)');
    expect(css('input').backgroundColor).toBe('rgb(4, 4, 4)');
  });

  it.each([
    ['one value', {}, true],
    ['size={1}', { size: 1 }, true],
    ['size={3}', { size: 3 }, false],
    ['multiple', { multiple: true }, false],
    ['multiple and size={1}', { multiple: true, size: 1 }, false],
  ])('with %s, has an arrow: %s', (_, props, arrow) => {
    const { backgroundImage } = show(<Days {...props} />).css();

    expect(backgroundImage !== 'none').toBe(arrow);
  });

  it.each(['ltr', 'rtl'])('keeps its text away from the arrow in %s', (direction) => {
    const { css } = show(<Days />, MOUSE, { dir: direction });
    const { backgroundPosition, paddingLeft, paddingRight } = css();
    const [arrow, text] =
      direction === 'ltr' ? [paddingRight, paddingLeft] : [paddingLeft, paddingRight];

    expect([arrow, text]).toEqual(['28px', '12px']);
    // From the end of the line: the browser gives `right` as 100% less the distance.
    expect(backgroundPosition.includes('100%')).toBe(direction === 'ltr');
  });

  it.each([
    ['a text', <InputGroupAddon key="a">days</InputGroupAddon>, '18px'],
    [
      'a button',
      <InputGroupAddon key="a">
        <Button>Go</Button>
      </InputGroupAddon>,
      '24px',
    ],
    [
      'a bar',
      <InputGroupAddon data-placement="bottom" key="a">
        days
      </InputGroupAddon>,
      '28px',
    ],
  ])('keeps the room of the arrow before %s in a group', (_, addon, padding) => {
    const { css } = show(
      <InputGroup>
        <Days />
        {addon}
      </InputGroup>,
    );

    expect(css().paddingRight).toBe(padding);
  });

  it('is as tall as an Input, and fills a Field', () => {
    const { box } = show(
      <>
        <Input aria-label="Name" />
        <Field>
          <FieldLabel>Day</FieldLabel>
          <Days aria-label={undefined} />
        </Field>
      </>,
    );

    expect(box().height).toBe(box('input').height);
    expect(box().width).toBe(400);
  });

  it.each([
    ['a required one, with nothing chosen', { required: true }, 'rgb(2, 2, 2)'],
    ['a required one, with a value', { defaultValue: 'mon', required: true }, 'rgb(1, 1, 1)'],
    ['an optional one, where empty is a choice', {}, 'rgb(1, 1, 1)'],
  ])('has the color of its text for %s', (_, props, color) => {
    expect(show(<Days {...props} />).css().color).toBe(color);
  });

  it('has the color of a placeholder when the empty option cannot be chosen', () => {
    const { css } = show(
      <NativeSelect aria-label="Day" defaultValue="">
        <option disabled value="">
          Choose a day
        </option>
        <option value="mon">Monday</option>
      </NativeSelect>,
    );

    expect(css().color).toBe('rgb(2, 2, 2)');
  });

  it('shows the same when it is disabled and when it is focusable too', () => {
    const { css } = show(
      <>
        <Days className="native" disabled />
        <Days className="focusable" disabled focusable />
      </>,
    );
    const look = (name: string) => {
      const { backgroundColor, backgroundImage, borderColor, color, cursor, opacity } = css(name);

      return { backgroundColor, backgroundImage, borderColor, color, cursor, opacity };
    };

    expect(look('.focusable')).toEqual(look('.native'));
    expect(look('.native')).toMatchObject({ color: 'rgb(2, 2, 2)', opacity: '1' });
  });

  it.each([
    ['multiple', { multiple: true }],
    ['size', { size: 3 }],
  ])('has the padding of a field on touch with %s, which a phone may show closed', (_, props) => {
    expect(show(<Days {...props} />, TOUCH).css().paddingLeft).toBe('12px');
    cleanup();
    expect(show(<Days {...props} />).css().paddingLeft).toBe('4px');
  });

  it('has the arrow in the color of its text, when the app changes it around it', () => {
    const { css } = show(<Days />, MOUSE, {
      style: { '--jarl-input-color': 'rgb(6 6 6)' } as CSSProperties,
    });

    expect(css().color).toBe('rgb(6, 6, 6)');
    expect(css().backgroundImage).toContain('rgb(6, 6, 6)');
  });

  // Chromium draws a ring around the option that the keys are on, in a color for its own background.
  it('shows which of the chosen options the keyboard is on', async () => {
    const { css } = show(<Days defaultValue={['mon', 'tue']} multiple />);

    await userEvent.tab();
    await userEvent.keyboard('{Control>}{ArrowDown}{/Control}');

    const { outlineColor, outlineOffset, webkitTextFillColor } = css('option:checked');

    expect(webkitTextFillColor).toBe('rgb(7, 7, 7)');
    expect(outlineColor).toBe('rgb(7, 7, 7)');
    expect(Number.parseFloat(outlineOffset)).toBeLessThan(0);
  });

  // Firefox scrolls to the start of the option.
  it('keeps its padding when the option chosen is wider than the list', async () => {
    const { get } = show(
      <NativeSelect aria-label="Day" multiple style={{ inlineSize: 80 }}>
        <option value="long">The first Monday of the month</option>
        <option value="mon">Mon</option>
      </NativeSelect>,
    );

    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowUp}');
    expect(getValues()).toEqual(['long']);
    expect(get().scrollLeft).toBe(0);
  });

  it('has the arrow of the system in forced colors, which paint no gradient', () => {
    const { css } = show(<Days />, { ...MOUSE, 'forced-colors': 'active' });

    expect(css().appearance).toBe('auto');
    expect(css().backgroundImage).toBe('none');
  });

  it('keeps an arrow color and size of the app', () => {
    const { css } = show(<Days />, MOUSE, {
      style: {
        '--jarl-native-select-arrow-color': 'rgb(5 5 5)',
        '--jarl-native-select-arrow-size': '1rem',
      } as CSSProperties,
    });

    expect(css().backgroundImage).toContain('rgb(5, 5, 5)');
    expect(css().paddingRight).toBe('36px');
  });
});
