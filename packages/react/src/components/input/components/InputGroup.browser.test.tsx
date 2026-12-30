import { render } from '@testing-library/react';
import { describe, expect, inject, it } from 'vitest';
import type { CSSProperties, ReactNode } from 'react';

import { type Device, simulate } from '@/__tests__/theme.test-utils';
import { Button } from '@/components/button';
import { InputNumber, InputNumberDecrement, InputNumberIncrement } from '@/components/input-number';
import { Textarea } from '@/components/textarea';

import { Input } from './Input';
import { InputGroup } from './InputGroup';
import { InputGroupAddon } from './InputGroupAddon';

const MOUSE = { hover: 'hover', pointer: 'fine' };
const TOUCH = { hover: 'none', pointer: 'coarse' };
const STYLES = Object.values(inject('themeStyles')).join('');

interface Options {
  css?: string;
  device?: Device;
  /** Of the text in the browser's settings, in pixels. */
  text?: number;
  width?: number;
}

const show = (
  children: ReactNode,
  { css = '', device = MOUSE, text = 16, width = 400 }: Options = {},
) => {
  const { container } = render(
    <>
      <style>
        {simulate(STYLES, device)}
        {`:root { font: ${text}px/1.5 sans-serif; }`}
        {css}
      </style>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', inlineSize: width }}>
        {children}
      </div>
    </>,
  );
  const all = (selector: string) => [...container.querySelectorAll<HTMLElement>(selector)];
  const get = (selector: string) => all(selector)[0] as HTMLElement;
  const group = get('.jarl-input-group');

  return {
    all,
    get,
    group,
    /** From the inside of the frame. */
    box: (selector: string) => {
      const frame = group.getBoundingClientRect();
      const { height, left, right, top, width: inline } = get(selector).getBoundingClientRect();

      return {
        bottom: frame.bottom - group.clientTop - (top + height),
        height,
        left: left - frame.left - group.clientLeft,
        right: frame.right - group.clientLeft - right,
        top: top - frame.top - group.clientTop,
        width: inline,
      };
    },
  };
};

const number = <InputNumber aria-label="Quantity" className="field" defaultValue={12} />;
const text = <Input aria-label="Coupon" className="field" defaultValue="SUMMER" />;
const steppers = (
  <InputGroupAddon className="steppers">
    <InputNumberDecrement />
    <InputNumberIncrement />
  </InputGroupAddon>
);

const GROUPS: Record<string, ReactNode> = {
  'stepper buttons': (
    <InputGroup>
      {number}
      {steppers}
    </InputGroup>
  ),
  'stepper buttons that are a Button': (
    <InputGroup>
      {number}
      <InputGroupAddon>
        <InputNumberDecrement render={<Button />} />
        <InputNumberIncrement render={<Button />} />
      </InputGroupAddon>
    </InputGroup>
  ),
  'stepper buttons, in a form': (
    <InputGroup>
      <InputNumber aria-label="Quantity" className="field" defaultValue={12} name="quantity" />
      {steppers}
    </InputGroup>
  ),
  'a unit and stepper buttons': (
    <InputGroup>
      {number}
      <InputGroupAddon className="unit">kg</InputGroupAddon>
      {steppers}
    </InputGroup>
  ),
  'a currency and stepper buttons': (
    <InputGroup>
      <InputGroupAddon className="prefix">€</InputGroupAddon>
      {number}
      {steppers}
    </InputGroup>
  ),
  'a stepper button at each side': (
    <InputGroup>
      <InputGroupAddon className="before">
        <InputNumberDecrement />
      </InputGroupAddon>
      {number}
      <InputGroupAddon className="after">
        <InputNumberIncrement />
      </InputGroupAddon>
    </InputGroup>
  ),
  'a prefix': (
    <InputGroup>
      <InputGroupAddon className="prefix">http</InputGroupAddon>
      {text}
    </InputGroup>
  ),
  'a button': (
    <InputGroup>
      {text}
      <InputGroupAddon>
        <Button>Apply</Button>
      </InputGroupAddon>
    </InputGroup>
  ),
  'a button before the field': (
    <InputGroup>
      <InputGroupAddon>
        <Button>Find</Button>
      </InputGroupAddon>
      {text}
    </InputGroup>
  ),
  'long buttons before the field': (
    <InputGroup>
      <InputGroupAddon>
        <Button>Search all</Button>
        <Button>Clear</Button>
      </InputGroupAddon>
      {text}
    </InputGroup>
  ),
  'a prefix and a button': (
    <InputGroup>
      <InputGroupAddon className="prefix">http</InputGroupAddon>
      {text}
      <InputGroupAddon>
        <Button>Apply</Button>
        <Button>Clear</Button>
      </InputGroupAddon>
    </InputGroup>
  ),
  'a stepper button at each side and a unit': (
    <InputGroup>
      <InputGroupAddon className="before">
        <InputNumberDecrement />
      </InputGroupAddon>
      {number}
      <InputGroupAddon className="unit">kg</InputGroupAddon>
      <InputGroupAddon className="after">
        <InputNumberIncrement />
      </InputGroupAddon>
    </InputGroup>
  ),
  'two buttons': (
    <InputGroup>
      {text}
      <InputGroupAddon>
        <Button>Apply</Button>
        <Button>Clear</Button>
      </InputGroupAddon>
    </InputGroup>
  ),
  'a Textarea and a button': (
    <InputGroup>
      <Textarea aria-label="Message" className="field" />
      <InputGroupAddon>
        <Button>Send</Button>
      </InputGroupAddon>
    </InputGroup>
  ),
  'a bar and stepper buttons': (
    <InputGroup>
      {number}
      {steppers}
      <InputGroupAddon className="bar" data-placement="bottom">
        Up to 9
      </InputGroupAddon>
    </InputGroup>
  ),
};

const WIDTHS: [string, Options][] = [96, 128, 160, 240, 320].flatMap((width) => [
  [`${width}px`, { width }],
  [`${width}px, with touch`, { device: TOUCH, width }],
]);
const LARGE: [string, Options][] = [150, 158, 200, 239, 288].flatMap((width) => [
  [`${width}px, with the text at 200%`, { text: 32, width }],
  [`${width}px, with the text at 200% and touch`, { device: TOUCH, text: 32, width }],
]);

describe.each(Object.entries(GROUPS))('An InputGroup with %s', (_, group) => {
  it.each([...WIDTHS, ...LARGE])('cuts nothing off at %s', (_name, options) => {
    const { all, box, group: frame, get } = show(group, options);
    const target = options.device === TOUCH ? 44 : 32;

    expect(frame.offsetWidth).toBe(options.width);

    // Nothing goes past the frame, except the line of the stepper buttons, under it.
    for (const child of all('.jarl-input-group-addon, .field')) {
      const outer = frame.getBoundingClientRect();

      expect.soft(child.getBoundingClientRect().left).toBeGreaterThanOrEqual(outer.left - 0.1);
      expect.soft(child.getBoundingClientRect().right).toBeLessThanOrEqual(outer.right + 0.1);
    }

    for (const button of all('button')) {
      const { height, left, right, top, width } = button.getBoundingClientRect();
      const outer = frame.getBoundingClientRect();

      expect.soft(left, 'left').toBeGreaterThanOrEqual(outer.left + 0.9);
      expect.soft(right, 'right').toBeLessThanOrEqual(outer.right - 0.9);
      expect.soft(top, 'top').toBeGreaterThanOrEqual(outer.top + 0.9);
      expect.soft(top + height, 'bottom').toBeLessThanOrEqual(outer.bottom - 0.9);
      if (button.className.includes('crement')) {
        expect.soft(width, 'width').toBeGreaterThanOrEqual(target);
      } else {
        // The focus ring takes 4px.
        expect.soft(left, 'ring').toBeGreaterThanOrEqual(outer.left + 4.9);
        expect.soft(right, 'ring').toBeLessThanOrEqual(outer.right - 4.9);
        // A word is not broken.
        expect.soft(height, 'height').toBeLessThan(4 * (options.text ?? 16));
      }
    }

    for (const addon of all('.unit, .prefix')) {
      const range = document.createRange();
      range.selectNodeContents(addon);

      expect.soft(range.getClientRects(), 'lines').toHaveLength(1);
    }

    // The value keeps the padding of the field at both sides, also in a row of its own.
    const field = getComputedStyle(get('.field'));
    const { left, right } = box('.field');
    const padding = 0.75 * (options.text ?? 16);

    expect(left + Number.parseFloat(field.paddingInlineStart)).toBeGreaterThan(padding - 0.1);
    expect(right + Number.parseFloat(field.paddingInlineEnd)).toBeGreaterThan(padding - 0.1);
    expect(get('.field').offsetWidth).toBeGreaterThanOrEqual(3 * (options.text ?? 16));
  });

  it('has a single row with room for it, as wide as it was asked to be', () => {
    const { get, group: frame } = show(group, { width: 320 });
    const rows = get('.bar') ? 2 : 1;

    if (!get('textarea')) {
      expect(frame.offsetHeight).toBe(rows * 38 + 2);
    }
    expect(frame.offsetWidth).toBe(320);
  });
});

describe('An InputGroup with no room', () => {
  it('puts the stepper buttons in a row under the field, with a line around each', () => {
    const { box, get, group } = show(GROUPS['stepper buttons'], { width: 96 });

    expect(group.offsetHeight).toBe(2 * 38 + 2);
    expect(box('.jarl-input-number-decrement')).toMatchObject({ bottom: 0, left: 0 });
    expect(box('.jarl-input-number-increment')).toMatchObject({ bottom: 0, right: 0 });
    // Over the last pixel of the field: the row is no taller.
    expect(box('.steppers').top).toBe(37);
    expect(getComputedStyle(get('.steppers')).borderTopWidth).toBe('1px');
  });

  it('puts them from one side to the other, whatever goes before the field', () => {
    const { box } = show(GROUPS['a currency and stepper buttons'], { width: 128 });

    expect(box('.prefix').left).toBe(0);
    expect(box('.jarl-input-number-decrement').left).toBe(0);
    expect(box('.jarl-input-number-increment').right).toBe(0);
  });

  it('leaves the line of the stepper buttons out of sight in a single row', () => {
    const { box } = show(GROUPS['stepper buttons'], { width: 320 });

    // The frame covers it.
    expect(box('.steppers')).toMatchObject({ bottom: 0, right: 0, top: -1, width: 65 });
    expect(box('.field')).toMatchObject({ left: 0, right: 65 });
  });

  it('makes a row of each when there is a stepper button at each side', () => {
    const shown = GROUPS['a stepper button at each side'];
    const { box, group } = show(shown, { width: 100 });

    expect(group.offsetHeight).toBe(3 * 38 + 2);
    expect(box('.jarl-input-number-decrement')).toMatchObject({ left: 0, right: 0, top: 0 });
    expect(box('.jarl-input-number-increment')).toMatchObject({ bottom: 0, left: 0, right: 0 });

    // Never a button beside the field and the other one below.
    for (let width = 96; width < 130; width++) {
      expect.soft([40, 116], `${width}px`).toContain(show(shown, { width }).group.offsetHeight);
    }
  });

  it('keeps a button that goes down at the end, and a unit at the start', () => {
    const button = show(GROUPS['a button'], { width: 96 });

    expect(button.group.offsetHeight).toBeGreaterThan(60);
    expect(button.box('button').right).toBe(4);

    const unit = show(GROUPS['a unit and stepper buttons'], { width: 80 });

    expect(unit.box('.unit').left).toBe(0);
    expect(getComputedStyle(unit.get('.unit')).paddingInlineStart).toBe('12px');
  });

  it('puts a long button in a row of its own, with its text in one line', () => {
    const { box, group } = show(
      <InputGroup>
        {text}
        <InputGroupAddon>
          <Button>Apply it to the whole order</Button>
        </InputGroupAddon>
      </InputGroup>,
      { width: 256 },
    );

    expect(group.offsetHeight).toBeGreaterThan(60);
    expect(box('button').height).toBeLessThan(40);
    expect(box('.field').right).toBe(12);
  });

  it('gives the same width to the buttons that do not fit in one row', () => {
    const { all } = show(
      <InputGroup>
        {text}
        <InputGroupAddon>
          <Button>Apply</Button>
          <Button>Remove the coupon</Button>
        </InputGroupAddon>
      </InputGroup>,
      { width: 200 },
    );
    const [first, second] = all('button').map((button) => button.getBoundingClientRect());

    expect(second?.top).toBeGreaterThan(first?.top ?? 0);
    expect(second?.width).toBe(first?.width);
  });

  it('keeps the padding of a text of several lines in a row of its own', () => {
    const { box, get } = show(
      <InputGroup>
        <InputGroupAddon className="prefix">example.com/a/long/path/to/some/page/</InputGroupAddon>
        {text}
      </InputGroup>,
      { width: 200 },
    );

    expect(box('.prefix').height).toBeGreaterThan(48);
    expect(getComputedStyle(get('.prefix')).paddingBlockStart).toBe('7px');
    expect(box('.field').left).toBe(0);
  });

  it('counts only the addons that are there', () => {
    const { box, group } = show(
      <InputGroup>
        <InputGroupAddon hidden>
          <InputNumberDecrement />
        </InputGroupAddon>
        <InputGroupAddon hidden>kg</InputGroupAddon>
        {number}
        <InputGroupAddon hidden>kg</InputGroupAddon>
        <InputGroupAddon>
          <InputNumberIncrement />
        </InputGroupAddon>
        <InputGroupAddon hidden>kg</InputGroupAddon>
      </InputGroup>,
      { width: 88 },
    );

    expect(group.offsetHeight).toBe(40);
    expect(box('.field').left).toBe(0);
    expect(box('.jarl-input-number-increment').right).toBe(0);
  });

  it('lets a button before the field take all of its presses', () => {
    const { get } = show(GROUPS['a button before the field'], { width: 320 });
    const { bottom, right, top } = get('button').getBoundingClientRect();

    expect(document.elementFromPoint(right - 2, (top + bottom) / 2)).toBe(get('button'));
  });

  it('keeps the text away from the addon with another padding on the field', () => {
    for (const style of [{ paddingInline: 0 }, { '--jarl-input-px': '0px' }]) {
      const { box, get } = show(
        <InputGroup>
          <InputGroupAddon className="prefix">
            <span>€</span>
          </InputGroupAddon>
          <Input aria-label="Price" className="field" style={style as CSSProperties} />
        </InputGroup>,
      );
      const { paddingInlineStart } = getComputedStyle(get('.field'));

      expect(box('.field').left + Number.parseFloat(paddingInlineStart)).toBeGreaterThanOrEqual(
        box('.prefix span').left + box('.prefix span').width,
      );
    }
  });

  it('gives a bar the whole width, whatever goes at the sides', () => {
    const { box } = show(
      <InputGroup>
        <InputGroupAddon className="bar" data-placement="bottom">
          Help
        </InputGroupAddon>
        <InputGroupAddon className="prefix">€</InputGroupAddon>
        {number}
        <InputGroupAddon className="unit">kg</InputGroupAddon>
      </InputGroup>,
      { width: 200 },
    );

    expect(box('.bar')).toMatchObject({ bottom: 0, left: 0, right: 0 });
    expect(box('.prefix').left).toBe(0);
    expect(box('.unit').right).toBe(0);
  });

  it('gives a stepper button the whole row, also with a unit after the field', () => {
    const { box } = show(GROUPS['a stepper button at each side and a unit'], { width: 96 });

    for (const button of ['decrement', 'increment']) {
      expect(box(`.jarl-input-number-${button}`)).toMatchObject({ left: 0, right: 0 });
    }
  });

  it('keeps the padding of a long prefix in a row of its own', () => {
    const { get, group } = show(
      <InputGroup>
        <InputGroupAddon className="prefix">example.com/a/long/path/to/some/page/</InputGroupAddon>
        {text}
      </InputGroup>,
      { width: 160 },
    );
    const range = document.createRange();
    range.selectNodeContents(get('.prefix'));

    expect(range.getBoundingClientRect().right).toBeLessThanOrEqual(
      group.getBoundingClientRect().right - 13,
    );
  });

  it.each(['inline-flex', 'flex', 'fit-content'])(
    'has a single row in a parent as wide as its content (%s)',
    (kind) => {
      for (const [name, group] of Object.entries(GROUPS)) {
        for (const inlineSize of ['5ch', '2rem', '4rem']) {
          const { get, group: frame } = show(
            <div style={kind === 'fit-content' ? { inlineSize: 'fit-content' } : { display: kind }}>
              {group}
            </div>,
            { css: `.field { inline-size: ${inlineSize}; }`, width: 600 },
          );
          const { paddingInlineEnd, paddingInlineStart, width } = getComputedStyle(get('.field'));
          const text = Number.parseFloat(width);
          const label = `${name}, ${inlineSize}`;

          if (!get('textarea')) {
            expect.soft(frame.offsetHeight, label).toBe((get('.bar') ? 2 : 1) * 38 + 2);
          }
          expect.soft(text, label).toBeGreaterThanOrEqual(inlineSize === '4rem' ? 64 : 48);
          expect
            .soft(
              text - Number.parseFloat(paddingInlineStart) - Number.parseFloat(paddingInlineEnd),
              label,
            )
            .toBeGreaterThanOrEqual(inlineSize === '4rem' ? 40 : 24);
        }
      }
    },
  );

  it('leaves the field the same room with a prefix as without it', () => {
    const [alone, prefixed] = [false, true].map((isThere) => {
      const { get } = show(
        <div style={{ display: 'inline-flex' }}>
          <InputGroup>
            {isThere && <InputGroupAddon>€</InputGroupAddon>}
            <Input aria-label="Price" className="field" style={{ inlineSize: '4rem' }} />
          </InputGroup>
        </div>,
      );
      const { paddingInlineEnd, paddingInlineStart, width } = getComputedStyle(get('.field'));

      return (
        Number.parseFloat(width) -
        Number.parseFloat(paddingInlineStart) -
        Number.parseFloat(paddingInlineEnd)
      );
    });

    // Only the padding of the prefix is left.
    expect(alone).toBe(40);
    expect(prefixed).toBe(52);
  });

  it.each(['top', 'bottom'])('draws no line next to a bar at the %s, with room', (placement) => {
    const { get } = show(
      <InputGroup>
        <InputGroupAddon data-placement={placement}>Help</InputGroupAddon>
        <InputGroupAddon className="before">
          <InputNumberDecrement />
        </InputGroupAddon>
        {number}
        <InputGroupAddon className="after">
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>,
    );

    expect(
      getComputedStyle(get(placement === 'top' ? '.after' : '.before'))[
        placement === 'top' ? 'borderTopWidth' : 'borderBottomWidth'
      ],
    ).toBe('0px');
  });

  it.each([MOUSE, TOUCH])('takes the CSS of the app for a single row, or a width: %o', (device) => {
    const { group } = show(GROUPS['stepper buttons'], {
      css: '.jarl-input-group { flex-wrap: nowrap; }',
      device,
      width: 100,
    });
    const table = show(
      <table>
        <tbody>
          <tr>
            <td>A product with a long name</td>
            <td>
              <InputGroup style={{ minInlineSize: '9rem' }}>
                <InputNumber
                  aria-label="Quantity"
                  className="field"
                  style={{ inlineSize: '4rem' } as CSSProperties}
                />
                {steppers}
              </InputGroup>
            </td>
          </tr>
        </tbody>
      </table>,
      { device, width: 200 },
    );
    const height = device === TOUCH ? 44 : 40;

    expect(group.offsetHeight).toBe(height);
    expect(table.group.offsetHeight).toBe(height);
  });
});
