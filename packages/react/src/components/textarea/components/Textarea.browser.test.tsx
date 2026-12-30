import { act, render } from '@testing-library/react';
import { describe, expect, inject, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { CSSProperties, ReactNode } from 'react';

import { simulate } from '@/__tests__/theme.test-utils';
import { Button } from '@/components/button';
import { Field, FieldLabel } from '@/components/field';
import { Input, InputGroup, InputGroupAddon } from '@/components/input';
import { InputNumber, InputNumberDecrement, InputNumberIncrement } from '@/components/input-number';

import { Textarea } from './Textarea';
import type { TextareaProps } from '../types/Textarea.types';

const LINE = 24;
// The padding and the border of a field: 40px with one row.
const EDGES = 16;
const heightOf = (rows: number) => rows * LINE + EDGES;
const lines = (count: number) => Array.from({ length: count }, (_, index) => index).join('\n');

// The browser of the tests may have a touch screen, where a row is taller.
const TOUCH = { hover: 'none', pointer: 'coarse' };
const THEME = simulate(Object.values(inject('themeStyles')).join(''), {
  hover: 'hover',
  pointer: 'fine',
});

const show = (children: ReactNode, css = THEME) => {
  const { container, rerender } = render(<Page css={css}>{children}</Page>);
  const get = <E extends HTMLElement = HTMLElement>(selector: string) =>
    container.querySelector(selector) as E;

  return {
    get,
    box: (selector: string) => get(selector).getBoundingClientRect(),
    rerender: (next: ReactNode) => rerender(<Page css={css}>{next}</Page>),
    textarea: get<HTMLTextAreaElement>('textarea'),
  };
};

const Page = ({ children, css }: { children: ReactNode; css: string }) => (
  <>
    <style>{css}</style>
    <div style={{ font: '16px/1.5 sans-serif', inlineSize: 400 }}>{children}</div>
  </>
);

const Growing = (props: TextareaProps) => (
  <Textarea aria-label="Message" data-autogrow {...props} />
);

/** As in the browsers with `field-sizing` and no typed `attr()`. */
const withoutAttr = THEME.replaceAll('attr(cols type(<number>))', 'none');

describe('Textarea with the theme', () => {
  it('grows and shrinks with what is typed, and with nothing else', async () => {
    const { textarea } = show(<Growing rows={2} />);

    expect(textarea.offsetHeight).toBe(heightOf(2));

    textarea.focus();
    await userEvent.keyboard('a{Enter}b{Enter}c{Enter}d');
    expect(textarea.offsetHeight).toBe(heightOf(4));
    expect(textarea.scrollHeight).toBe(textarea.clientHeight);

    await userEvent.clear(textarea);
    expect(textarea.offsetHeight).toBe(heightOf(2));
    expect(textarea.offsetWidth).toBe(400);
    expect(textarea.hasAttribute('style')).toBe(false);
  });

  it('grows with a value set by code, a reset of the form and less room', () => {
    const { get, rerender, textarea } = show(
      <form>
        <Growing defaultValue={lines(5)} />
      </form>,
    );

    textarea.value = lines(8);
    expect(textarea.offsetHeight).toBe(heightOf(8));

    act(() => get<HTMLFormElement>('form').reset());
    expect(textarea.offsetHeight).toBe(heightOf(5));

    textarea.value = 'some words that need more than two lines once there is less room for them';
    expect(textarea.offsetHeight).toBe(heightOf(2));

    rerender(
      <form style={{ inlineSize: 150 }}>
        <Growing defaultValue={lines(5)} />
      </form>,
    );
    expect(textarea.offsetHeight).toBeGreaterThan(heightOf(3));
  });

  it.each([
    ['as it is', THEME],
    ['with no typed attr()', withoutAttr],
  ])('has `rows` as its minimum, %s', (_, css) => {
    expect(withoutAttr).not.toBe(THEME);

    for (const rows of [undefined, 1, 2, 3, 4, 5, 6, 8, 10]) {
      const { textarea } = show(<Growing rows={rows} />, css);

      expect.soft(textarea.offsetHeight, `rows ${rows}`).toBe(heightOf(rows ?? 2));
    }
  });

  it('stops at --jarl-textarea-max-rows and scrolls', () => {
    const { textarea } = show(
      <Growing
        defaultValue={lines(9)}
        style={{ '--jarl-textarea-max-rows': 4 } as CSSProperties}
      />,
    );

    expect(textarea.offsetHeight).toBe(heightOf(4));
    expect(textarea.scrollHeight).toBeGreaterThan(textarea.clientHeight);
  });

  it('grows inside an InputGroup', () => {
    const { get, textarea } = show(
      <InputGroup>
        <Growing rows={3} />
      </InputGroup>,
    );

    expect(get('.jarl-input-group').offsetHeight).toBe(heightOf(3));

    textarea.value = lines(6);
    expect(get('.jarl-input-group').offsetHeight).toBe(heightOf(6));
    expect(get('.jarl-input-group').offsetWidth).toBe(400);
  });

  it.each([
    ['of `cols`', THEME, false],
    ['of its container with no typed attr()', withoutAttr, true],
  ])('has the width %s when `cols` is given', (_, css, isWide) => {
    const { get, textarea } = show(
      <InputGroup>
        <Growing cols={10} />
      </InputGroup>,
      css,
    );
    const width = get('.jarl-input-group').offsetWidth;

    textarea.value = 'a line that is longer than ten characters';

    expect(width === 400).toBe(isWide);
    expect(get('.jarl-input-group').offsetWidth).toBe(width);
  });

  it.each([
    ['without data-autogrow', {}],
    ['with data-autogrow={false}', { 'data-autogrow': false }],
  ])('keeps the height of `rows` and the handle %s', (_, props) => {
    const { textarea } = show(
      <Textarea aria-label="Message" defaultValue={lines(9)} rows={3} {...props} />,
    );

    expect(textarea.offsetHeight).toBe(heightOf(3));
    expect(getComputedStyle(textarea).resize).toBe('vertical');
  });

  it.each(['height', 'py', 'px', 'border-width'])(
    'takes --jarl-input-%s: 0 with no unit',
    (name) => {
      const [bare, withUnit] = ['0', '0px'].map((value) => {
        const { textarea } = show(
          <Growing
            cols={10}
            rows={5}
            style={{ [`--jarl-input-${name}`]: value } as CSSProperties}
          />,
        );

        return [textarea.offsetWidth, textarea.offsetHeight];
      });

      expect(bare).toEqual(withUnit);
      expect(bare?.[1]).toBeGreaterThan(5 * LINE);
    },
  );

  it('has the height of `rows` when the maximum is less', () => {
    const { textarea } = show(
      <Growing rows={5} style={{ '--jarl-textarea-max-rows': 3 } as CSSProperties} />,
    );

    expect(textarea.offsetHeight).toBe(heightOf(5));
  });

  it('puts its text where an Input has it', () => {
    const { textarea, get } = show(
      <>
        <Input aria-label="Name" />
        <Textarea aria-label="Message" rows={1} />
      </>,
    );
    const input = getComputedStyle(get('input'));
    const styles = getComputedStyle(textarea);

    expect(styles.paddingInlineStart).toBe(input.paddingInlineStart);
    expect(textarea.offsetHeight).toBe(get('input').offsetHeight);
    expect((textarea.clientHeight - LINE) / 2).toBe(Number.parseFloat(styles.paddingTop));
  });
});

it('a disabled Textarea is not sent, unless it stays focusable', () => {
  const { get } = show(
    <form>
      <Textarea aria-label="One" defaultValue="1" disabled name="one" />
      <Textarea aria-label="Two" defaultValue="2" disabled focusable name="two" />
    </form>,
  );

  expect([...new FormData(get<HTMLFormElement>('form'))]).toEqual([['two', '2']]);
});

const Group = ({
  children,
  ...addon
}: {
  'data-align'?: string;
  'data-placement'?: string;
  children?: ReactNode;
}) => (
  <InputGroup>
    <InputGroupAddon className="text" {...addon}>
      @
    </InputGroupAddon>
    <Growing defaultValue={lines(5)} />
    <InputGroupAddon className="action" {...addon}>
      <Button>Send</Button>
    </InputGroupAddon>
    {children}
  </InputGroup>
);

/** Of the content of an addon, from the top of the group. */
const center = ({ box }: ReturnType<typeof show>, selector: string) => {
  const { height, top } = box(selector);

  return top + height / 2 - box('.jarl-input-group').top;
};

const FIRST = EDGES / 2 + LINE / 2;
const MIDDLE = EDGES / 2 + 2.5 * LINE;
const LAST = EDGES / 2 + 4.5 * LINE;

describe('The addons of an InputGroup with the theme', () => {
  it.each([
    [undefined, FIRST, LAST],
    ['start', FIRST, FIRST],
    ['center', MIDDLE, MIDDLE],
    ['end', LAST, LAST],
  ])('data-align %s puts each one next to its line', (align, text, action) => {
    const shown = show(<Group data-align={align} />);

    expect(center(shown, '.text')).toBeCloseTo(text, 0);
    expect(center(shown, '.jarl-button')).toBeCloseTo(action, 0);
  });

  it('data-placement puts an addon above or below the field, with its full width', () => {
    const { box, get } = show(
      <InputGroup>
        <InputGroupAddon className="top" data-placement="top">
          To: Ada
        </InputGroupAddon>
        <InputGroupAddon className="side">@</InputGroupAddon>
        <Growing />
        <InputGroupAddon className="bottom" data-placement="bottom">
          <span>0/200</span>
          <Button>Send</Button>
        </InputGroupAddon>
      </InputGroup>,
    );
    const inner = get('.jarl-input-group').clientWidth;

    expect(box('.top').bottom).toBeLessThanOrEqual(box('textarea').top);
    expect(box('.bottom').top).toBeGreaterThanOrEqual(box('textarea').bottom);
    expect(get('.top').offsetWidth).toBe(inner);
    expect(get('.bottom').offsetWidth).toBe(inner);
    // `@` has its own, and goes over the one of the field.
    expect(box('textarea').left + 12).toBe(box('.side').right);
    expect(getComputedStyle(get('textarea')).paddingInline).toBe('12px');
    expect(getComputedStyle(get('.bottom')).paddingInline).toBe('12px 4px');
  });

  it('data-placement works with an Input, whatever the order they are written in', () => {
    const { box } = show(
      <InputGroup>
        <InputGroupAddon data-placement="bottom">As in your passport</InputGroupAddon>
        <Input aria-label="Name" />
      </InputGroup>,
    );

    expect(box('.jarl-input-group-addon').top).toBeGreaterThanOrEqual(box('input').bottom);
  });

  it('keeps the bar in view when the field is at its maximum', () => {
    const { box } = show(
      <div style={{ '--jarl-textarea-max-rows': 3 } as CSSProperties}>
        <InputGroup>
          <Growing defaultValue={lines(20)} />
          <InputGroupAddon data-placement="bottom">0/200</InputGroupAddon>
        </InputGroup>
      </div>,
    );

    expect(box('.jarl-input-group-addon').bottom).toBeLessThan(box('.jarl-input-group').bottom);
    expect(box('.jarl-input-group').height).toBeLessThan(heightOf(5));
  });

  it('wraps the buttons of a bar that do not fit, with room for their focus ring', () => {
    const { container } = render(
      <Page css={simulate(Object.values(inject('themeStyles')).join(''), TOUCH)}>
        <InputGroup style={{ inlineSize: 288 }}>
          <Growing />
          <InputGroupAddon data-placement="bottom">
            {[...'ABCDEFGH'].map((name) => (
              <Button key={name}>{name}</Button>
            ))}
          </InputGroupAddon>
        </InputGroup>
      </Page>,
    );
    const group = container.querySelector('.jarl-input-group') as HTMLElement;
    const inner = group.getBoundingClientRect().right - group.clientLeft;

    for (const button of container.querySelectorAll('button')) {
      expect(inner - button.getBoundingClientRect().right).toBeGreaterThanOrEqual(4);
    }
  });

  it('keeps a text of two lines in a bar away from the frame', () => {
    const { box, get } = show(
      <InputGroup style={{ inlineSize: 200 }}>
        <InputGroupAddon data-placement="top">
          <span>To: Ada Lovelace and four more people</span>
        </InputGroupAddon>
        <Growing />
      </InputGroup>,
    );

    expect(get('span').offsetHeight).toBeGreaterThan(LINE);
    expect(box('span').top - box('.jarl-input-group').top).toBeGreaterThan(5);
  });

  it('is no wider than a flex item with a long word', () => {
    const { textarea } = show(
      <div style={{ display: 'flex', inlineSize: 300 }}>
        <div style={{ flex: 1 }}>
          <Growing defaultValue="https://example.com/settings/notifications/weekly-digest" />
        </div>
      </div>,
    );

    expect(textarea.offsetWidth).toBe(300);
  });

  it('keeps its bar within reach in a short flex column', () => {
    const { get } = show(
      <div
        className="column"
        style={{ blockSize: 200, display: 'flex', flexDirection: 'column', overflow: 'auto' }}
      >
        <InputGroup>
          <Growing defaultValue={lines(10)} />
          <InputGroupAddon data-placement="bottom">
            <Button>Send</Button>
          </InputGroupAddon>
        </InputGroup>
      </div>,
    );

    expect(get('.column').scrollHeight).toBe(get('.jarl-input-group').offsetHeight);
    expect(get('.jarl-input-group').offsetHeight).toBeGreaterThan(heightOf(10));
  });

  it('puts a long addon in a row of its own, with a bar and without it', () => {
    for (const bar of [false, true]) {
      const { box, get, textarea } = show(
        <InputGroup style={{ inlineSize: 288 }}>
          <InputGroupAddon>
            <span>https://example.com/a/long/path/to/some/other/page</span>
          </InputGroupAddon>
          <Growing />
          {bar && <InputGroupAddon data-placement="bottom">Help</InputGroupAddon>}
        </InputGroup>,
      );
      const group = box('.jarl-input-group');

      expect(get('span').offsetHeight).toBeGreaterThan(LINE);
      expect(box('span').top).toBe(group.top + EDGES / 2);
      expect(textarea.getBoundingClientRect().top).toBeGreaterThan(box('span').bottom);
      expect(textarea.getBoundingClientRect().left).toBe(group.left + 1);
    }
  });

  it('puts the line of the steppers between the field and their bar', () => {
    const { get } = show(
      <InputGroup>
        <InputNumber aria-label="Guests" />
        <InputGroupAddon data-placement="bottom">
          <InputNumberDecrement />
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>,
    );

    expect(getComputedStyle(get('.jarl-input-group-addon')).borderWidth).toBe('1px 0px 0px');
  });

  it('a hidden bar changes nothing', () => {
    const [without, hidden] = [false, true].map((isThere) => {
      const { get } = show(
        <InputGroup style={{ inlineSize: 200 }}>
          <InputGroupAddon>https://example.com/a/long/path</InputGroupAddon>
          <Input aria-label="Name" />
          {isThere && (
            <InputGroupAddon data-placement="bottom" hidden>
              Help
            </InputGroupAddon>
          )}
        </InputGroup>,
      );

      return get('.jarl-input-group').offsetHeight;
    });

    expect(hidden).toBe(without);
  });

  it('an Input keeps its height with a bar, and a short group its addon', () => {
    const { get } = show(
      <>
        <InputGroup>
          <Input aria-label="Name" />
          <InputGroupAddon data-placement="bottom">Help</InputGroupAddon>
        </InputGroup>
        <InputGroup
          className="short"
          style={{ '--jarl-input-height': '2rem', '--jarl-input-py': '0px' } as CSSProperties}
        >
          <InputGroupAddon className="unit">€</InputGroupAddon>
          <Input aria-label="Price" />
        </InputGroup>
      </>,
    );

    expect(get('input').offsetHeight).toBe(38);
    expect(get('.short').offsetHeight).toBe(32);
    expect(get('.unit').offsetHeight).toBe(30);
  });

  it('fills a Field', () => {
    const { get } = show(
      <Field>
        <FieldLabel>Message</FieldLabel>
        <InputGroup>
          <Textarea cols={5} />
        </InputGroup>
      </Field>,
    );

    expect(get('.jarl-input-group').offsetWidth).toBe(400);
  });
});
