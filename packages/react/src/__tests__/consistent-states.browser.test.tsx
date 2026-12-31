import { cleanup, render } from '@testing-library/react';
import { describe, expect, inject, it } from 'vitest';
import type { ReactNode } from 'react';

import { Button } from '@/components/button';
import { Checkbox } from '@/components/checkbox';
import { FieldGroup, FieldLegend } from '@/components/field';
import { Input, InputGroup, InputGroupAddon } from '@/components/input';
import { InputNumber, InputNumberDecrement, InputNumberIncrement } from '@/components/input-number';
import { NativeSelect } from '@/components/native-select';
import { Radio, RadioGroup } from '@/components/radio';
import { Switch } from '@/components/switch';
import { Textarea } from '@/components/textarea';

import { type Device, simulate } from './theme.test-utils';

// The same state has to look the same in every component. Each token has a color of its own here, so a
// component that takes another role is told apart even where the palette gives both the same shade.

const themeStyles = Object.values(inject('themeStyles')).join('');

const TOKENS = [...new Set(themeStyles.match(/--jarl-(?:color|palette)-[\w-]+/g))];
const colorFor = (token: string) => `rgb(${TOKENS.indexOf(token) + 1}, 0, 99)`;
const colorOf = (role: string) => colorFor(`--jarl-color-${role}`);

const MOUSE = { hover: 'hover', pointer: 'fine' };
const TOUCH = { hover: 'none', pointer: 'coarse' };
const FORCED = { ...MOUSE, 'forced-colors': 'active' };

const show = (children: ReactNode, device: Device = MOUSE) => {
  const { container } = render(
    <>
      <style>{`:root { ${TOKENS.map((name) => `${name}: ${colorFor(name)};`).join('')} }`}</style>
      <style>{simulate(themeStyles, device)}</style>
      <div style={{ font: '16px/1.5 sans-serif' }}>{children}</div>
    </>,
  );

  return (selector: string, pseudo?: string) => {
    const element = container.querySelector(selector) as Element;

    expect(element, selector).not.toBeNull();

    // A value halfway through its transition is not the one of the rule.
    for (const animation of document.getAnimations()) {
      animation.finish();
    }

    return getComputedStyle(element, pseudo);
  };
};

const hovered = { 'data-simulate-hover': '' };
const pressed = { ...hovered, 'data-simulate-active': '' };
const focused = { 'data-simulate-focus-visible': '' };

/** Every control with a box of its own. */
const Controls = ({
  invalid,
  ...props
}: {
  disabled?: boolean;
  focusable?: boolean;
  invalid?: boolean;
}) => (
  <>
    <Button {...props}>Save</Button>
    <Input aria-label="Name" invalid={invalid} {...props} />
    <Textarea aria-label="Message" invalid={invalid} {...props} />
    <NativeSelect aria-label="Plan" invalid={invalid} {...props} />
    <Checkbox aria-label="Accept" invalid={invalid} {...props} />
    <Radio aria-label="Free" invalid={invalid} value="free" {...props} />
    <Switch aria-label="Wi-Fi" invalid={invalid} {...props} />
  </>
);

const CONTROLS = [
  '.jarl-button',
  '.jarl-input',
  '.jarl-textarea',
  '.jarl-native-select',
  '.jarl-checkbox',
  '.jarl-radio',
  '.jarl-switch',
];
const ringOf = (color: string) => `${color} 0px 0px 0px 1px, ${color} 0px 0px 0px 1px`;
const INVALID_RING = ringOf(colorOf('danger'));
const FIELDS = ['.jarl-input', '.jarl-textarea', '.jarl-native-select'];
const TOGGLES = ['.jarl-checkbox', '.jarl-radio', '.jarl-switch'];

describe('The theme, in the same state', () => {
  it.each(CONTROLS)('disabled: %s has the fill and the border of a disabled control', (name) => {
    const { backgroundColor, borderTopColor } = show(<Controls disabled />)(name);

    expect(backgroundColor).toBe(colorOf('surface-disabled'));
    expect(borderTopColor).toBe(colorOf('border-disabled'));
  });

  it.each(CONTROLS)('focused: the ring of %s is 2px away', (name) => {
    const { outlineOffset, outlineWidth } = show(<Controls {...focused} />)(name);

    expect(outlineOffset).toBe('2px');
    expect(outlineWidth).toBe('2px');
  });

  it.each(CONTROLS)('%s takes 120ms to change', (name) => {
    expect(show(<Controls />)(name).transitionDuration).toMatch(/^0\.12s(, 0\.12s)*$/);
  });

  it.each(CONTROLS)('%s changes at once with reduced motion', (name) => {
    const styles = show(<Controls />, { ...MOUSE, 'prefers-reduced-motion': 'reduce' });

    expect(styles(name).transitionProperty).toBe('none');
  });

  it('the buttons of a number field change as fast as the rest', () => {
    const steppers = (
      <InputGroup>
        <InputNumber aria-label="Seats" />
        <InputGroupAddon>
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>
    );

    expect(show(steppers)('.jarl-input-number-increment').transitionDuration).toMatch(/^0\.12s/);
  });

  it.each([
    ['a mouse', MOUSE, 40],
    ['touch', TOUCH, 44],
  ])('in a row, with %s, everything has one height', (_, device, height) => {
    const row = show(
      <>
        <Button>Save</Button>
        <Input aria-label="Name" />
        <InputGroup className="number">
          <InputNumber aria-label="Seats" />
          <InputGroupAddon>
            <InputNumberDecrement />
            <InputNumberIncrement render={<Button />} />
          </InputGroupAddon>
        </InputGroup>
        <InputGroup className="search">
          <Input aria-label="Search" />
          <InputGroupAddon>
            <Button>Go</Button>
          </InputGroupAddon>
        </InputGroup>
        <Textarea aria-label="Message" className="message" rows={1} />
        <Textarea aria-label="Notes" className="notes" data-autogrow rows={1} />
        <NativeSelect aria-label="Plan" className="plan">
          <option>Free</option>
        </NativeSelect>
        <InputGroup className="unit">
          <NativeSelect aria-label="Unit">
            <option>kg</option>
          </NativeSelect>
          <InputGroupAddon>
            <Button>Send</Button>
          </InputGroupAddon>
        </InputGroup>
        <InputGroup className="reply">
          <InputGroupAddon>@</InputGroupAddon>
          <Textarea aria-label="Reply" data-autogrow rows={1} />
          <InputGroupAddon>
            <Button>Send</Button>
          </InputGroupAddon>
        </InputGroup>
      </>,
      device,
    );

    for (const name of [
      '.jarl-button',
      '.jarl-input',
      '.number',
      '.search',
      '.message',
      '.notes',
      '.plan',
      '.unit',
      '.reply',
    ]) {
      expect.soft(row(name).height, name).toBe(`${height}px`);
    }
  });

  it.each([
    ['the default height', '44px', {}],
    ['a taller group', '48px', { '--jarl-input-height': '3rem' }],
    ['no border', '44px', { '--jarl-input-border-width': '0' }],
  ])('on touch, a Button fills its group: %s', (_, height, style) => {
    const styles = show(
      <InputGroup style={style as object}>
        <Input aria-label="Search" />
        <InputGroupAddon>
          <Button>x</Button>
        </InputGroupAddon>
      </InputGroup>,
      TOUCH,
    );
    const border = Number.parseFloat(styles('.jarl-input-group').borderTopWidth);

    expect(styles('.jarl-input-group').height).toBe(height);
    expect(styles('.jarl-button').height).toBe(`${Number.parseFloat(height) - 2 * border - 8}px`);
    expect(styles('.jarl-button').minWidth).toBe('34px');
  });

  it.each(['.jarl-checkbox', '.jarl-radio'])('checked and hovered: %s changes its fill', (name) => {
    const styles = show(
      <>
        <Checkbox aria-label="Accept" defaultChecked {...hovered} />
        <Radio aria-label="Free" defaultChecked value="free" {...hovered} />
      </>,
    )(name);

    expect(styles.backgroundColor).not.toBe(colorOf('inverse'));
    expect(styles.borderTopColor).toBe(styles.backgroundColor);
  });

  it.each(['.jarl-checkbox', '.jarl-radio'])(
    'invalid and hovered: the mark of %s has the color of the error',
    (name) => {
      const styles = show(<Controls invalid {...hovered} />);

      expect(styles(name, '::before').backgroundColor).toBe(colorOf('danger'));
    },
  );

  // The red of the border has the contrast of its gray: without colors, both look the same.
  it.each([...FIELDS, ...TOGGLES])('invalid: %s has a border twice as wide', (name) => {
    expect(show(<Controls />)(name).boxShadow).toBe('none');
    cleanup();
    expect(show(<Controls invalid />)(name).boxShadow).toBe(INVALID_RING);
  });

  it.each([...FIELDS, ...TOGGLES])('disabled wins over invalid: %s', (name) => {
    expect(show(<Controls disabled invalid />)(name).boxShadow).toBe('none');
    cleanup();
    expect(show(<Controls disabled focusable invalid />)(name).boxShadow).toBe('none');
  });

  it('invalid: the options of a group have it, chosen or not', () => {
    const styles = show(
      <RadioGroup aria-label="Plan" defaultValue="free" invalid>
        <Radio className="chosen" value="free" />
        <Radio className="other" value="pro" />
      </RadioGroup>,
    );

    expect(styles('.chosen').boxShadow).toBe(INVALID_RING);
    expect(styles('.other').boxShadow).toBe(INVALID_RING);
  });

  it('invalid: a group has it around its frame, and not its field', () => {
    const group = (disabled: boolean) => (
      <InputGroup>
        <InputNumber aria-label="Seats" disabled={disabled} invalid />
        <InputGroupAddon>
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>
    );
    const styles = show(group(false));

    expect(styles('.jarl-input-group').boxShadow).toBe(INVALID_RING);
    expect(styles('.jarl-input').boxShadow).toBe('none');
    cleanup();
    expect(show(group(true))('.jarl-input-group').boxShadow).toBe('none');
  });

  it('invalid: a color of the consumer reaches the whole border', () => {
    const styles = show(
      <Input
        aria-label="Name"
        invalid
        style={{ '--jarl-input-invalid-border-color': 'rgb(9, 9, 9)' } as object}
      />,
    )('.jarl-input');

    expect(styles.borderTopColor).toBe('rgb(9, 9, 9)');
    expect(styles.boxShadow).toBe(ringOf('rgb(9, 9, 9)'));
  });

  it('chosen: an option of a list has the fill of a checked Checkbox', () => {
    const list = (disabled: boolean) => (
      <>
        <Checkbox aria-label="Accept" defaultChecked />
        <NativeSelect aria-label="Days" defaultValue={['mon']} disabled={disabled} multiple>
          <option value="mon">Monday</option>
        </NativeSelect>
        <NativeSelect aria-label="Plan" defaultValue={['pro']} multiple>
          <option className="unavailable" disabled value="pro">
            Pro
          </option>
        </NativeSelect>
      </>
    );
    const styles = show(list(false));
    const disabled = colorOf('text-disabled');

    expect(styles('.unavailable').backgroundImage).toContain(disabled);

    expect(styles('option').backgroundImage).toContain(styles('.jarl-checkbox').backgroundColor);
    expect(styles('option').webkitTextFillColor).toBe(
      styles('.jarl-checkbox', '::before').backgroundColor,
    );
    cleanup();

    // The fill of a disabled control is already the one of the whole list.
    expect(show(list(true))('option').backgroundImage).toContain(disabled);
  });

  it('hovered: Switch takes the fill of a hovered Button', () => {
    const styles = show(<Controls {...hovered} />);

    expect(styles('.jarl-button').backgroundColor).toBe(colorOf('surface-hover'));
    expect(styles('.jarl-switch').backgroundColor).toBe(colorOf('surface-hover'));
  });

  it.each([
    ['hovered', hovered],
    ['pressed', pressed],
  ])('%s: the border of a filled Button follows its fill, and no other does', (_, state) => {
    const styles = show(
      <>
        <Button className="solid" data-variant="solid" {...state} />
        <Button className="color" data-color="blue" {...state} />
        <Button className="outline" data-color="blue" data-variant="outline" {...state} />
        <Button className="outline-at-rest" data-color="blue" data-variant="outline" />
        <Button className="ghost" data-color="blue" data-variant="ghost" {...state} />
        <Button
          className="custom"
          style={{ ['--jarl-button-border-color' as string]: 'red' }}
          {...state}
        />
      </>,
    );

    // Transparent, over the fill.
    for (const name of ['.solid', '.color', '.ghost']) {
      expect(styles(name).borderTopColor, name).toBe('rgba(0, 0, 0, 0)');
      expect(styles(name).backgroundClip, name).toBe('border-box');
    }

    expect(styles('.outline').borderTopColor).toBe(styles('.outline-at-rest').borderTopColor);
    expect(styles('.custom').borderTopColor).toBe('rgb(255, 0, 0)');
  });

  // Browsers print no backgrounds by default.
  it('printed: a filled Button has a border of its own', () => {
    const styles = show(
      <>
        <Button className="solid" data-variant="solid" />
        <Button className="ghost" data-variant="ghost" />
      </>,
      { ...MOUSE, media: 'print' },
    );

    expect(styles('.solid').borderTopColor).toBe(colorOf('inverse'));
    expect(styles('.ghost').borderTopColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('disabled: a Button with a color or a variant keeps its own look', () => {
    const styles = show(
      <>
        <Button className="color" data-color="blue" disabled />
        <Button className="outline" data-variant="outline" disabled />
        <Button className="ghost" data-variant="ghost" disabled />
      </>,
    );

    expect(styles('.color').borderTopColor).toBe(colorFor('--jarl-palette-blue-200'));
    expect(styles('.outline').backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(styles('.outline').borderTopColor).toBe(colorOf('border-disabled'));
    expect(styles('.ghost').borderTopColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('disabled: the legend of a RadioGroup is gray, as that of a FieldGroup', () => {
    const styles = show(
      <>
        <FieldGroup disabled>
          <FieldLegend>Topics</FieldLegend>
        </FieldGroup>
        <RadioGroup disabled>
          <legend>Plan</legend>
          <Radio value="free">Free</Radio>
        </RadioGroup>
      </>,
    );

    expect(styles('.jarl-field-legend').color).toBe(colorOf('text-disabled'));
    expect(styles('.jarl-radio-group > legend').color).toBe(colorOf('text-disabled'));
  });

  it('disabled: the line of the buttons of a number field has the color of its frame', () => {
    const styles = show(
      <InputGroup>
        <InputNumber aria-label="Seats" disabled />
        <InputGroupAddon>
          <InputNumberDecrement />
          <InputNumberIncrement />
        </InputGroupAddon>
      </InputGroup>,
    );
    const frame = styles('.jarl-input-group').borderTopColor;

    expect(styles('.jarl-input-group-addon').borderInlineStartColor).toBe(frame);
    expect(styles('.jarl-input-number-increment').borderInlineStartColor).toBe(frame);
  });

  it('focused: the ring of a label is rounded', () => {
    const styles = show(
      <>
        <Checkbox>Accept</Checkbox>
        <Radio value="free">Free</Radio>
        <Switch>Wi-Fi</Switch>
      </>,
    );

    for (const name of TOGGLES) {
      expect(styles(`${name}-label`).borderRadius, name).toBe('4px');
      expect(styles(`${name}-label`).columnGap, name).toBe('8px');
    }
  });

  // The rules of forced colors, without the browser replacing the colors.
  describe('in forced colors', () => {
    it.each([...FIELDS, ...TOGGLES])('invalid: %s has a dashed border', (name) => {
      expect(show(<Controls invalid />, FORCED)(name).borderTopStyle).toBe('dashed');
    });

    it.each([...FIELDS, ...TOGGLES])('disabled wins over invalid: %s', (name) => {
      expect(show(<Controls disabled invalid />, FORCED)(name).borderTopStyle).toBe('solid');
    });

    it('invalid: the dashes of a Switch that is on are not over its fill', () => {
      const styles = show(<Switch aria-label="Wi-Fi" defaultChecked invalid />, FORCED);

      expect(styles('.jarl-switch').backgroundClip).toBe('padding-box');
    });

    it.each([
      ['invalid', { invalid: true }, 'dashed'],
      ['invalid and disabled', { disabled: true, invalid: true }, 'solid'],
    ])('a group with an %s field', (_, state, style) => {
      const styles = show(
        <InputGroup>
          <Input aria-label="Name" {...state} />
        </InputGroup>,
        FORCED,
      );

      expect(styles('.jarl-input-group').borderTopStyle).toBe(style);
    });

    it('focused: the ring of a group has the color of the others', () => {
      const styles = show(
        <>
          <Button {...focused}>Save</Button>
          <InputGroup>
            <Input aria-label="Name" {...focused} />
          </InputGroup>
        </>,
        FORCED,
      );

      expect(styles('.jarl-input-group').outlineColor).toBe(styles('.jarl-button').outlineColor);
    });
  });
});
